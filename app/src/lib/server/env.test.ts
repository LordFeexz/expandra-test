import { describe, expect, it } from 'vitest';
import { validateEnvironment } from './env';

const valid = {
	DATABASE_URL: 'postgresql://127.0.0.1/expandra_test',
	BETTER_AUTH_URL: 'http://127.0.0.1:5173',
	BETTER_AUTH_SECRET: 'example-test-only-secret-at-least-32-characters'
};

describe('server environment', () => {
	it('accepts PostgreSQL and starts without AI configuration', async () => {
		await expect(validateEnvironment(valid)).resolves.toEqual(valid);
	});

	it('names a missing database URL', async () => {
		await expect(validateEnvironment({ ...valid, DATABASE_URL: undefined })).rejects.toThrow(
			'Missing or invalid server configuration: DATABASE_URL'
		);
	});

	it.each(['postgres://', 'postgres:bogus', 'postgresql://localhost', 'postgresql:///db'])(
		'rejects an incomplete PostgreSQL target: %s',
		async (DATABASE_URL) => {
			await expect(validateEnvironment({ ...valid, DATABASE_URL })).rejects.toThrow('DATABASE_URL');
		}
	);

	it('canonicalizes a trailing slash in the authentication origin', async () => {
		await expect(
			validateEnvironment({ ...valid, BETTER_AUTH_URL: valid.BETTER_AUTH_URL + '/' })
		).resolves.toEqual(valid);
	});

	it.each(['/nested', '/?query=secret', '/#fragment'])(
		'rejects an auth origin with %s',
		async (suffix) => {
			await expect(
				validateEnvironment({ ...valid, BETTER_AUTH_URL: valid.BETTER_AUTH_URL + suffix })
			).rejects.toThrow('BETTER_AUTH_URL');
		}
	);

	it('names invalid fields without logging their values', async () => {
		const input = {
			DATABASE_URL: 'https://private-db-value.invalid',
			BETTER_AUTH_URL: 'ftp://private-origin.invalid',
			BETTER_AUTH_SECRET: 'private-secret'
		};
		await expect(validateEnvironment(input)).rejects.toThrow(
			/^Missing or invalid server configuration: DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL$/
		);
	});
});
