import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173';
const databaseURL = process.env.TEST_DATABASE_URL;
if (!databaseURL) throw new Error('Set TEST_DATABASE_URL to a disposable, migrated database');

export default defineConfig({
	testDir: './tests',
	workers: 2,
	expect: { timeout: 10_000 },
	use: { baseURL },
	webServer: [4173, 4174].map((port) => {
		const origin = 'http://127.0.0.1:' + port;
		return {
			command: 'node build',
			url: origin + '/api/health',
			env: {
				DATABASE_URL: databaseURL,
				BETTER_AUTH_URL: origin + '/',
				BETTER_AUTH_SECRET: 'example-test-only-secret-at-least-32-characters',
				OPENAI_API_KEY: '',
				ORIGIN: origin,
				HOST: '127.0.0.1',
				PORT: String(port)
			}
		};
	})
});
