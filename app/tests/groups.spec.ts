import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import postgres from 'postgres';
import { z } from 'zod';

const origin = 'http://127.0.0.1:4174';
const groupResult = z.object({
	data: z.object({ id: z.uuid(), name: z.string(), version: z.number() })
});
const inviteResult = z.object({
	data: z.object({ id: z.uuid(), url: z.url(), expiresAt: z.iso.datetime() })
});
const snapshotResult = z.object({
	data: z.object({ members: z.array(z.object({ name: z.string() })), cursor: z.string() })
});

function post(api: APIRequestContext, route: string, data?: unknown, key = crypto.randomUUID()) {
	return api.post(origin + route, { headers: { origin, 'idempotency-key': key }, data });
}

async function signup(page: Page, name: string) {
	await page.goto('/signup');
	await page.getByLabel('Display name').fill(name);
	await page.getByLabel('Email').fill(`member-${crypto.randomUUID()}@example.test`);
	await page.getByLabel('Password').fill('test-only-password-42');
	await page.getByRole('button', { name: 'Create account' }).click();
	await page.waitForURL(origin + '/welcome');
}

function attachConsoleGuard(page: Page, errors: string[]) {
	page.on('pageerror', (error) => errors.push(error.message));
	page.on('console', (message) => {
		if (message.type() === 'error') errors.push(message.text());
	});
}

test('private rooms, invitation lifecycle, and last-member departure', async ({
	browser
}, info) => {
	test.setTimeout(90_000);
	const contextOptions = { baseURL: origin, reducedMotion: 'reduce' as const };
	const hostContext = await browser.newContext({
		...contextOptions,
		viewport: { width: 390, height: 844 },
		colorScheme: 'dark',
		permissions: ['clipboard-read', 'clipboard-write']
	});
	const memberContext = await browser.newContext({
		...contextOptions,
		viewport: { width: 1440, height: 900 },
		colorScheme: 'light'
	});
	const outsiderContext = await browser.newContext(contextOptions);
	const anonContext = await browser.newContext(contextOptions);
	const dbUrl = process.env.TEST_DATABASE_URL;
	if (!dbUrl) throw new Error('Missing TEST_DATABASE_URL');
	const sql = postgres(dbUrl, { max: 1 });
	const consoleErrors: string[] = [];
	try {
		// Unauthenticated requests fail closed with 401.
		expect((await anonContext.request.get(origin + '/api/groups')).status()).toBe(401);
		expect(
			(
				await anonContext.request.post(origin + '/api/groups', {
					headers: { origin, 'idempotency-key': crypto.randomUUID() },
					data: { name: 'Anon' }
				})
			).status()
		).toBe(401);
		expect(
			(
				await anonContext.request.post(origin + '/api/invites/preview', {
					headers: { origin },
					data: { token: 'a'.repeat(43) }
				})
			).status()
		).toBe(401);

		const [host, member, outsider] = await Promise.all([
			hostContext.newPage(),
			memberContext.newPage(),
			outsiderContext.newPage()
		]);
		attachConsoleGuard(host, consoleErrors);
		attachConsoleGuard(member, consoleErrors);
		await signup(host, 'Alex host');
		await signup(member, 'Leo member');
		await signup(outsider, 'Nina outsider');
		await host.screenshot({ path: info.outputPath('onboarding-mobile-dark.png') });

		// Cross-origin and missing-origin writes are rejected with 403.
		expect(
			(
				await host.request.post(origin + '/api/groups', {
					headers: { origin: 'https://outside.example', 'idempotency-key': crypto.randomUUID() },
					data: { name: 'Blocked' }
				})
			).status()
		).toBe(403);
		expect(
			(
				await host.request.post(origin + '/api/invites/join', {
					data: { token: 'a'.repeat(43) }
				})
			).status()
		).toBe(403);

		// Outsider creates their own room to verify cross-group invite revocation is denied.
		const outsiderGroup = await groupResult.parseAsync(
			await (await post(outsider.request, '/api/groups', { name: 'General' })).json()
		);

		await host.getByLabel('Group name').fill('Website launch');
		await host.getByRole('button', { name: 'Create group' }).click();
		await expect(host.getByRole('heading', { name: 'Website launch' })).toBeVisible();
		const room = new URL(host.url()).pathname;
		const id = await z.uuid().parseAsync(room.split('/').at(-1));
		const prefix = '/api/groups/' + id;
		await host.screenshot({ path: info.outputPath('room-mobile-dark.png') });

		expect(await (await outsider.request.get('/api/groups')).json()).toEqual({
			data: [outsiderGroup.data]
		});
		expect((await outsider.request.get(prefix + '/snapshot')).status()).toBe(404);
		const outsiderRoom = await outsider.goto(room);
		expect(outsiderRoom?.status()).toBe(404);
		expect((await post(outsider.request, prefix + '/invitations')).status()).toBe(404);
		expect(
			(
				await outsider.request.patch(origin + prefix, {
					headers: { origin },
					data: { name: 'Hijack', version: 1 }
				})
			).status()
		).toBe(404);
		expect(
			(
				await outsider.request.patch(origin + prefix, {
					headers: { origin: 'https://outside.example' },
					data: { name: 'Bad origin', version: 1 }
				})
			).status()
		).toBe(403);
		expect((await post(outsider.request, prefix + '/leave')).status()).toBe(404);

		// Drawer keyboard open, search empty state, member list, Escape focus return.
		const drawer = host.getByRole('button', { name: 'Open group drawer' });
		await drawer.focus();
		await host.keyboard.press('Enter');
		const navigation = host.getByRole('dialog', { name: 'Group navigation' });
		await expect(navigation).toBeVisible();
		await navigation.getByLabel('Search groups').fill('missing');
		await expect(navigation.getByText('No groups match your search.')).toBeVisible();
		await navigation.getByLabel('Search groups').clear();
		await expect(navigation.getByText('Alex host (you)')).toBeVisible();
		await host.screenshot({ path: info.outputPath('drawer-mobile-dark.png') });
		await host.keyboard.press('Escape');
		await expect(drawer).toBeFocused();

		await host.getByRole('button', { name: 'Invite members' }).click();
		await host.getByRole('button', { name: 'Create invitation link' }).click();
		const oldLink = host.getByLabel('Invitation link');
		await expect(oldLink).toHaveValue(/\/join\//);
		const revoked = await oldLink.inputValue();
		await host.getByRole('button', { name: 'Copy link' }).click();
		await expect(host.getByRole('dialog').getByRole('status')).toHaveText('Link copied.');
		await host.screenshot({
			path: info.outputPath('invite-mobile-dark.png'),
			mask: [oldLink],
			maskColor: '#343436'
		});
		await host.getByRole('button', { name: 'Revoke and replace' }).click();
		await expect(oldLink).not.toHaveValue(revoked);
		const active = await oldLink.inputValue();
		await expect(host.getByRole('dialog').getByRole('status')).toHaveText('Link ready to copy.');
		await host.getByRole('button', { name: 'Copy link' }).click();
		expect(await host.evaluate(() => navigator.clipboard.readText())).toBe(active);
		await host.keyboard.press('Escape');

		// Async clipboard race: close -> reopen before writeText resolves must not show "Link copied.".
		await host.getByRole('button', { name: 'Invite members' }).click();
		await host.evaluate(() => {
			const original = navigator.clipboard.writeText.bind(navigator.clipboard);
			(window as unknown as Record<string, unknown>).__resolveCopy = null;
			(window as unknown as Record<string, unknown>).__restoreCopy = () => {
				navigator.clipboard.writeText = original;
			};
			navigator.clipboard.writeText = () =>
				new Promise<void>((resolve) => {
					(window as unknown as Record<string, unknown>).__resolveCopy = resolve;
				});
		});
		await host.getByRole('button', { name: 'Copy link' }).click();
		await host.keyboard.press('Escape');
		await host.getByRole('button', { name: 'Invite members' }).click();
		await host.evaluate(() => {
			((window as unknown as Record<string, unknown>).__resolveCopy as (() => void) | null)?.();
			((window as unknown as Record<string, unknown>).__restoreCopy as (() => void) | null)?.();
		});
		await expect(host.getByRole('dialog').getByRole('status')).not.toHaveText('Link copied.');
		await host.keyboard.press('Escape');

		const tokenOf = (url: string) => new URL(url).pathname.split('/').at(-1)!;
		const activeToken = tokenOf(active);
		const creds = { token: tokenOf(revoked) };
		expect((await post(member.request, '/api/invites/join', creds)).status()).toBe(410);

		// Redacted DB check: neither invitations nor group_receipts stores raw token or /join/ path.
		const [activeRow] = await sql<{ id: string; raw_count: number }[]>`
			select id, (token_digest = ${activeToken} or token_digest like '%/join/%')::int as raw_count
			from invitations
			where group_id = ${id} and revoked_at is null
		`;
		expect(activeRow.raw_count).toBe(0);
		const receipts = await sql<{ result: string }[]>`
			select result::text as result from group_receipts
		`;
		for (const row of receipts) {
			expect(row.result).not.toContain(activeToken);
			expect(row.result).not.toContain('/join/');
		}

		// Cross-group revoke attempt by outsider (valid member of General) fails with 404 and leaves link active.
		expect(
			(
				await outsider.request.delete(origin + prefix + '/invitations/' + activeRow.id, {
					headers: { origin }
				})
			).status()
		).toBe(404);
		expect(
			(
				await outsider.request.delete(
					origin + '/api/groups/' + outsiderGroup.data.id + '/invitations/' + activeRow.id,
					{ headers: { origin } }
				)
			).status()
		).toBe(204);

		await member.goto('/welcome');
		await member.getByLabel('Invitation link').fill(active);
		await member.getByRole('button', { name: 'Preview invitation' }).click();
		await expect(member.getByText('Join Website launch?')).toBeVisible();
		await member.screenshot({ path: info.outputPath('preview-desktop-light.png') });
		await member.getByRole('button', { name: 'Join group' }).click();
		await expect(member.getByRole('heading', { name: 'Website launch' })).toBeVisible();
		await expect(member.getByText('Leo member (you)')).toBeVisible();
		await member.screenshot({ path: info.outputPath('room-desktop-light.png') });
		await member.emulateMedia({ colorScheme: 'dark' });
		await member.screenshot({ path: info.outputPath('room-desktop-dark.png') });
		await member.emulateMedia({ colorScheme: 'light' });

		const before = await snapshotResult.parseAsync(
			await (await member.request.get(prefix + '/snapshot')).json()
		);
		const key = crypto.randomUUID();
		const repeated = await Promise.all([
			post(member.request, '/api/invites/join', { token: activeToken }, key),
			post(member.request, '/api/invites/join', { token: activeToken }, key)
		]);
		expect(repeated.map((result) => result.status())).toEqual([201, 201]);
		const after = await snapshotResult.parseAsync(
			await (await member.request.get(prefix + '/snapshot')).json()
		);
		expect(after).toEqual(before);
		expect(after.data.members.map(({ name }) => name)).toEqual(['Alex host', 'Leo member']);

		// Re-join after leaving via valid invite restores membership.
		expect((await post(member.request, prefix + '/leave')).status()).toBe(204);
		expect((await member.request.get(prefix + '/snapshot')).status()).toBe(404);
		expect((await post(member.request, '/api/invites/join', { token: activeToken })).status()).toBe(
			201
		);
		expect((await member.request.get(prefix + '/snapshot')).status()).toBe(200);

		// Strict JSON version validation rejects boolean true and values above PostgreSQL int4 max.
		for (const badVersion of [true, 2_147_483_648]) {
			const invalidVersion = await host.request.patch(prefix, {
				headers: { origin },
				data: { name: 'Invalid rename', version: badVersion }
			});
			expect(invalidVersion.status()).toBe(422);
		}
		await host.getByRole('button', { name: 'Group settings' }).click();
		await host.getByRole('dialog').getByLabel('Group name').fill('Release room');
		await host.getByRole('button', { name: 'Save group name' }).click();
		await expect(host.getByRole('heading', { name: 'Release room', exact: true })).toBeVisible();
		await expect(host.getByRole('dialog').getByRole('status')).toHaveText('Group name saved.');
		const stale = await member.request.patch(prefix, {
			headers: { origin },
			data: { name: 'Stale', version: 1 }
		});
		expect(stale.status()).toBe(409);
		expect(await stale.json()).toMatchObject({
			error: { fields: { latest: { id, name: 'Release room', version: 2 } } }
		});
		await host.keyboard.press('Escape');

		// Uppercase group UUID reuses the exact same invite rotation receipt and returns HTTP 201.
		const rotateKey = crypto.randomUUID();
		const newInvite = await post(host.request, prefix + '/invitations', undefined, rotateKey);
		expect(newInvite.status()).toBe(201);
		const invitation = await inviteResult.parseAsync(await newInvite.json());
		const replayInvite = await post(
			host.request,
			'/api/groups/' + id.toUpperCase() + '/invitations',
			undefined,
			rotateKey
		);
		expect(replayInvite.status()).toBe(201);
		expect(await replayInvite.json()).toEqual(invitation);

		await sql`update invitations set expires_at = now() - interval '1 second' where id = ${invitation.data.id}`;
		expect(
			(
				await post(outsider.request, '/api/invites/preview', {
					token: tokenOf(invitation.data.url)
				})
			).status()
		).toBe(410);
		await outsider.goto(invitation.data.url);
		await expect(outsider.getByText(/invalid, revoked, or expired/)).toBeVisible();
		await outsider.screenshot({ path: info.outputPath('invite-unavailable.png') });

		// Copy -> Revoke clears "Link copied." and shows "Link revoked.".
		await host.emulateMedia({ colorScheme: 'light' });
		await host.reload();
		await host.getByRole('button', { name: 'Invite members' }).click();
		await host.getByRole('button', { name: 'Create invitation link' }).click();
		const freshLink = host.getByLabel('Invitation link');
		await expect(freshLink).toHaveValue(/\/join\//);
		const explicitlyRevoked = await freshLink.inputValue();
		await host.getByRole('button', { name: 'Copy link' }).click();
		await expect(host.getByRole('dialog').getByRole('status')).toHaveText('Link copied.');
		await host.getByRole('button', { name: 'Revoke link' }).click();
		await expect(freshLink).toHaveCount(0);
		await expect(host.getByRole('dialog').getByRole('status')).toHaveText('Link revoked.');
		expect(
			(
				await post(outsider.request, '/api/invites/preview', { token: tokenOf(explicitlyRevoked) })
			).status()
		).toBe(410);
		await host.keyboard.press('Escape');
		await host.screenshot({ path: info.outputPath('room-mobile-light.png') });

		// Nested Settings -> Leave focus containment and return.
		const fresh = await inviteResult.parseAsync(
			await (await post(host.request, prefix + '/invitations')).json()
		);
		expect((await post(member.request, prefix + '/leave')).status()).toBe(204);
		expect((await member.request.get(prefix + '/snapshot')).status()).toBe(404);
		const settingsButton = host.getByRole('button', { name: 'Group settings' });
		await settingsButton.focus();
		await host.keyboard.press('Enter');
		const leaveTrigger = host.getByRole('button', { name: 'Leave group' });
		await leaveTrigger.focus();
		await host.keyboard.press('Enter');
		await expect(host.getByRole('dialog', { name: 'Leave this group?' })).toBeVisible();
		await host.emulateMedia({ colorScheme: 'dark' });
		await host.screenshot({ path: info.outputPath('settings-leave-mobile-dark.png') });
		await host.keyboard.press('Escape');
		await expect(host.getByRole('dialog', { name: 'Leave this group?' })).toHaveCount(0);
		await expect(leaveTrigger).toBeFocused();
		await host.keyboard.press('Escape');
		await expect(settingsButton).toBeFocused();

		await settingsButton.click();
		await host.getByRole('button', { name: 'Leave group' }).click();
		await host.getByRole('button', { name: 'Confirm leave' }).click();
		await expect(host.getByRole('heading', { name: 'Welcome to Expandra' })).toBeVisible();
		expect(
			(
				await post(outsider.request, '/api/invites/join', { token: tokenOf(fresh.data.url) })
			).status()
		).toBe(410);
		const [retained] = await sql<
			{ count: number }[]
		>`select count(*)::integer as count from groups where id = ${id}`;
		expect(retained.count).toBe(1);

		const createKey = crypto.randomUUID();
		const creates = await Promise.all([
			post(host.request, '/api/groups', { name: 'Operations' }, createKey),
			post(host.request, '/api/groups', { name: 'Operations' }, createKey)
		]);
		const saved = await groupResult.parseAsync(await creates[0].json());
		expect(await creates[1].json()).toEqual(saved);
		expect(
			(await post(host.request, '/api/groups', { name: 'Different name' }, createKey)).status()
		).toBe(409);
		await host.goto('/');
		await expect(host.getByRole('heading', { name: 'Operations' })).toBeVisible();
		await post(host.request, '/api/groups', { name: 'Other room' });
		await host.reload();
		await host.getByRole('button', { name: 'Open group drawer' }).click();
		await host.getByRole('dialog').getByRole('link', { name: 'Other room' }).click();
		await expect(host.getByRole('heading', { name: 'Other room' })).toBeVisible();
		await host.goto('/');
		await expect(host.getByRole('heading', { name: 'Other room' })).toBeVisible();

		// Exact 80-character unbroken room name across 320/390/900/1440 light & dark.
		const longName = 'W'.repeat(80);
		const other = new URL(host.url()).pathname.split('/').at(-1)!;
		const rename = await host.request.patch('/api/groups/' + other, {
			headers: { origin },
			data: { name: longName, version: 1 }
		});
		expect(rename.status()).toBe(200);
		const longInvite = await inviteResult.parseAsync(
			await (await post(host.request, '/api/groups/' + other + '/invitations')).json()
		);

		for (const viewport of [
			{ width: 320, height: 568 },
			{ width: 390, height: 844 },
			{ width: 900, height: 900 },
			{ width: 1440, height: 900 }
		]) {
			for (const colorScheme of ['light', 'dark'] as const) {
				await host.setViewportSize(viewport);
				await host.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await host.reload();
				expect(
					await host.locator('html').evaluate((el) => el.scrollWidth <= window.innerWidth),
					`room overflow at ${viewport.width}px ${colorScheme}`
				).toBe(true);

				if (viewport.width === 320 && colorScheme === 'dark') {
					await host.screenshot({ path: info.outputPath('room-320-dark.png') });
				}
				if (viewport.width === 900 && colorScheme === 'light') {
					await host.screenshot({ path: info.outputPath('room-900-light.png') });
				}

				// Invite sheet (active link) with 80-char unbroken name.
				await host.getByRole('button', { name: 'Invite members' }).click();
				const longDialog = host.getByRole('dialog', { name: 'Invite to ' + longName });
				await expect(longDialog).toBeVisible();
				expect(
					await longDialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
					`invite dialog overflow at ${viewport.width}px ${colorScheme}`
				).toBe(true);
				const close = longDialog.getByRole('button', { name: 'Close' });
				await expect(close).toBeInViewport({ ratio: 1 });
				if (viewport.width <= 390) {
					await expect(close).toHaveCSS('width', '44px');
					await expect(close).toHaveCSS('height', '44px');
				}
				if (viewport.width === 320 && colorScheme === 'light') {
					await host.screenshot({
						path: info.outputPath('invite-long-name-mobile-light.png'),
						mask: [longDialog.getByLabel('Invitation link')],
						maskColor: '#343436'
					});
				}
				await close.click();

				// Drawer (<1050) or desktop sidebar (>=1050) with 80-char name.
				if (viewport.width < 1050) {
					await host.getByRole('button', { name: 'Open group drawer' }).click();
					const navDialog = host.getByRole('dialog', { name: 'Group navigation' });
					await expect(navDialog).toBeVisible();
					expect(
						await navDialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
						`drawer overflow at ${viewport.width}px ${colorScheme}`
					).toBe(true);
					if (viewport.width === 320 && colorScheme === 'dark') {
						await host.screenshot({ path: info.outputPath('drawer-long-name-320-dark.png') });
					}
					await host.keyboard.press('Escape');
				}
			}
		}

		// /welcome?new=1 wrapped 80-char button padding check at 320px dark & light.
		await host.setViewportSize({ width: 320, height: 568 });
		for (const colorScheme of ['dark', 'light'] as const) {
			await host.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
			await host.goto('/welcome?new=1');
			const roomChip = host.getByRole('link', { name: longName });
			await expect(roomChip).toBeVisible();
			await expect(roomChip).toHaveCSS('padding-top', '8px');
			await expect(roomChip).toHaveCSS('padding-bottom', '8px');
			expect(await host.locator('html').evaluate((el) => el.scrollWidth <= window.innerWidth)).toBe(
				true
			);
			if (colorScheme === 'dark') {
				await host.screenshot({ path: info.outputPath('welcome-long-name-320-dark.png') });
			}
		}

		// Join preview with 80-char unbroken name at 320px light.
		await member.setViewportSize({ width: 320, height: 568 });
		await member.goto(longInvite.data.url);
		await expect(member.getByText('Join ' + longName + '?')).toBeVisible();
		expect(await member.locator('html').evaluate((el) => el.scrollWidth <= window.innerWidth)).toBe(
			true
		);

		// GSAP entrance completes cleanly and clears transforms under no-preference and reduce.
		await host.setViewportSize({ width: 390, height: 844 });
		await host.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
		await host.goto('/g/' + other);
		await host.getByRole('button', { name: 'Open group drawer' }).click();
		const animatedContent = host.getByRole('dialog', { name: 'Group navigation' }).locator('> div');
		await host.waitForTimeout(300);
		await expect(animatedContent).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
		await host.emulateMedia({ reducedMotion: 'reduce' });
		await expect(animatedContent).toHaveCSS('transform', 'none');
		await host.keyboard.press('Escape');

		// 44px touch targets on mobile room header.
		for (const label of ['Open group drawer', 'Invite members', 'Group settings']) {
			const box = await host.getByRole('button', { name: label }).boundingBox();
			expect(box && box.width >= 44 && box.height >= 44, `${label} target >= 44px`).toBe(true);
		}

		// Check single-line button height stays 44px on welcome.
		await host.goto('/welcome?new=1');
		const createBtn = await host.getByRole('button', { name: 'Create group' }).boundingBox();
		expect(createBtn && createBtn.height >= 44).toBe(true);

		expect(consoleErrors).toEqual([]);
	} finally {
		await sql.end();
		await Promise.all([
			hostContext.close(),
			memberContext.close(),
			outsiderContext.close(),
			anonContext.close()
		]);
	}
});
