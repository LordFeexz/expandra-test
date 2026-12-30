import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { expect, test } from '@playwright/test';

test('the production build exits at startup without a database URL', () => {
	const env = {
		...process.env,
		BETTER_AUTH_URL: 'http://127.0.0.1:4173',
		BETTER_AUTH_SECRET: 'example-test-only-secret-at-least-32-characters'
	};
	Reflect.deleteProperty(env, 'DATABASE_URL');
	const result = spawnSync(process.execPath, ['build'], { env, encoding: 'utf8', timeout: 15_000 });
	expect(result.error).toBeUndefined();
	expect(result.status).toBe(1);
	expect(result.stderr).toContain('Missing or invalid server configuration: DATABASE_URL');
});

test('the production Node app reports database health without AI', async ({ request }) => {
	const response = await request.get('/api/health');
	expect(response.status()).toBe(200);
	expect(response.headers()['cache-control']).toBe('no-store');
	expect(await response.json()).toEqual({ data: { status: 'ok' } });
});

test('the auth endpoint is routed when the configured origin ends with a slash', async ({
	request
}) => {
	const response = await request.get('/api/auth/get-session');
	expect(response.status()).toBe(200);
	expect(await response.json()).toBeNull();
});

test('Node exits after serving a database request and receiving SIGTERM', async ({ request }) => {
	const child = spawn(process.execPath, ['build'], {
		env: {
			...process.env,
			DATABASE_URL: process.env.TEST_DATABASE_URL,
			BETTER_AUTH_URL: 'http://127.0.0.1',
			BETTER_AUTH_SECRET: 'example-test-only-secret-at-least-32-characters',
			HOST: '127.0.0.1',
			PORT: '0',
			ORIGIN: 'http://127.0.0.1'
		}
	});
	try {
		const [started] = (await once(child.stdout, 'data', {
			signal: AbortSignal.timeout(10_000)
		})) as [Buffer];
		const address = /Listening on (http:\/\/127\.0\.0\.1:\d+)/.exec(started.toString())?.[1];
		expect(address).toBeDefined();
		const response = await request.get(address + '/api/health');
		expect(response.status()).toBe(200);
		const exited = once(child, 'exit', { signal: AbortSignal.timeout(10_000) });
		child.kill('SIGTERM');
		expect(await exited).toEqual([0, null]);
	} finally {
		if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
	}
});

for (const viewport of [
	{ width: 390, height: 844 },
	{ width: 1440, height: 900 }
]) {
	for (const colorScheme of ['light', 'dark'] as const) {
		test(`sign-in screen at ${viewport.width}px in ${colorScheme} mode`, async ({ page }, info) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(error.message));
			page.on('console', (message) => {
				if (message.type() === 'error') errors.push(message.text());
			});
			await page.setViewportSize(viewport);
			await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
			await page.goto('/');
			await expect(page).toHaveTitle('Sign in · Expandra');
			await expect(page.getByRole('heading', { level: 1, name: 'Sign in' })).toBeVisible();
			await page.keyboard.press('Tab');
			await expect(page.getByLabel('Email')).toBeFocused();
			await expect(page.getByLabel('Email')).toHaveCSS('outline-width', '2px');
			await expect(page.locator('body')).toHaveCSS(
				'background-color',
				colorScheme === 'dark' ? 'rgb(17, 17, 19)' : 'rgb(255, 255, 255)'
			);
			expect(await page.locator('html').evaluate((html) => html.scrollWidth)).toBe(viewport.width);
			await page.screenshot({ path: info.outputPath('entry.png') });
			expect(errors).toEqual([]);
		});
	}
}
