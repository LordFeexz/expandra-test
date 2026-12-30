import { expect, test, type Page } from '@playwright/test';
import postgres from 'postgres';

const invite = '/join/abcdefghijklmnopqrstuvwx12345678';
const password = 'test-only-password-42';

async function register(page: Page, name: string, email: string) {
	await page.getByLabel('Display name').fill(name);
	await page.getByLabel('Email').fill(email);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Create account' }).click();
}

test('two sessions stay independent and a safe invite survives signup and login', async ({
	browser
}, info) => {
	const first = await browser.newContext({
		viewport: { width: 390, height: 844 },
		colorScheme: 'dark',
		reducedMotion: 'reduce'
	});
	const second = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		colorScheme: 'light',
		reducedMotion: 'reduce'
	});
	const email = `member-${crypto.randomUUID()}@example.test`;
	try {
		const a = await first.newPage();
		const b = await second.newPage();

		await a.goto(invite);
		await expect(a).toHaveURL(/\/login\?next=%2Fjoin%2F/);
		await a.getByRole('link', { name: 'Create account' }).click();
		await expect(a).toHaveURL(/\/signup\?next=%2Fjoin%2F/);
		await a.screenshot({ path: info.outputPath('signup-mobile-dark.png') });
		await register(a, 'First member', email);
		await expect(a).toHaveURL(new RegExp(invite + '$'));
		await expect(a.getByRole('heading', { name: 'Group invitation' })).toBeVisible();
		await a.screenshot({ path: info.outputPath('invite-mobile-dark.png') });
		await a.getByRole('link', { name: 'Back to your workspace' }).click();
		await expect(a.getByRole('heading', { name: 'Welcome to Expandra' })).toBeVisible();

		await b.goto('/signup');
		await b.screenshot({ path: info.outputPath('signup-desktop-light.png') });
		await register(b, 'Second member', `member-${crypto.randomUUID()}@example.test`);
		await expect(b.getByText('Second member')).toBeVisible();
		await b.screenshot({ path: info.outputPath('welcome-desktop-light.png') });

		const rejected = await a.request.post('/welcome?/signOut', {
			headers: { origin: 'https://outside.example' },
			form: {}
		});
		expect(rejected.status()).toBe(403);
		await a.reload();
		await expect(a.getByText('First member')).toBeVisible();

		await a.route(/\/welcome\?/, (route) => route.abort(), { times: 1 });
		await a.getByRole('button', { name: 'Sign out' }).click();
		await expect(a.getByRole('alert')).toHaveText('Could not sign out. Try again.');
		await a.screenshot({ path: info.outputPath('sign-out-retry.png') });
		await a.getByRole('button', { name: 'Sign out' }).click();
		await expect(a).toHaveURL(/\/login$/);
		await a.goto('/welcome');
		await expect(a).toHaveURL(/\/login$/);
		await a.reload();
		await expect(a.getByRole('heading', { name: 'Sign in' })).toBeVisible();

		await b.reload();
		await expect(b.getByText('Second member')).toBeVisible();

		await a.goto(invite);
		await a.getByLabel('Email').fill(email);
		await a.getByLabel('Password').fill(password);
		await a.route('**/login?next=*', (route) => route.abort(), { times: 1 });
		await a.getByRole('button', { name: 'Sign in' }).click();
		await expect(a.getByRole('alert')).toHaveText(
			'Could not reach the account service. Try again.'
		);
		await expect(a.getByLabel('Email')).toHaveValue(email);
		await expect(a.getByLabel('Password')).toHaveValue(password);
		await a.screenshot({ path: info.outputPath('sign-in-retry.png') });
		await a.getByRole('button', { name: 'Sign in' }).click();
		await expect(a).toHaveURL(new RegExp(invite + '$'));
	} finally {
		await first.close();
		await second.close();
	}
});

test('sign-in rejects invalid credentials and discards an external continuation', async ({
	page
}, info) => {
	await page.goto('/login?next=https://example.invalid/join/abcdef');
	await expect(page.getByRole('link', { name: 'Create account' })).toHaveAttribute(
		'href',
		'/signup'
	);
	await page.getByLabel('Email').fill('missing@example.test');
	await page.getByLabel('Password').fill(password);
	const gate = Promise.withResolvers<void>();
	await page.route('**/login?next=*', async (route) => {
		if (route.request().method() === 'POST') await gate.promise;
		await route.continue();
	});
	await page.getByRole('button', { name: 'Sign in' }).click();
	try {
		await expect(page.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
		await page.screenshot({ path: info.outputPath('login-pending.png') });
	} finally {
		gate.resolve();
	}
	await expect(page.getByRole('alert')).toHaveText('Email or password is incorrect.');
	await page.screenshot({ path: info.outputPath('login-error.png') });
});

test('auth attempts are limited using the connection address', async ({ request }) => {
	const statuses: number[] = [];
	for (let attempt = 1; attempt <= 4; attempt++) {
		const response = await request.post('/api/auth/sign-in/email', {
			headers: {
				origin: 'http://127.0.0.1:4173',
				'x-expandra-client-ip': `192.0.2.${attempt}`
			},
			data: { email: 'missing@example.test', password }
		});
		statuses.push(response.status());
	}
	expect(statuses.every((status) => status === 401 || status === 429)).toBe(true);
	expect(statuses.at(-1)).toBe(429);
});

test('the public registration handler rejects a blank display name before creating a session', async ({
	request
}) => {
	const email = `member-${crypto.randomUUID()}@example.test`;
	const response = await request.post('/api/auth/sign-up/email', {
		headers: { origin: 'http://127.0.0.1:4173' },
		data: { name: '  ', email, password }
	});
	expect(response.status()).toBe(400);
	expect(await response.json()).toMatchObject({
		message: 'Enter a display name with 1 to 80 characters.'
	});
	expect(response.headers()['set-cookie']).toBeUndefined();
	const databaseURL = process.env.TEST_DATABASE_URL;
	if (!databaseURL) throw new Error('Missing TEST_DATABASE_URL');
	const sql = postgres(databaseURL, { max: 1 });
	try {
		expect(await sql`select id from "user" where email = ${email}`).toHaveLength(0);
	} finally {
		await sql.end();
	}
});
