import { expect, it } from 'vitest';
import { entryDestination } from './entry';

const token = 'abcdefghijklmnopqrstuvwx12345678';

it('preserves a well-formed internal invite destination', async () => {
	const path = '/join/' + token;
	await expect(entryDestination(path)).resolves.toBe(path);
});

it.each([
	null,
	'//example.invalid/join/' + token,
	'https://example.invalid/join/' + token,
	'/\\example.invalid/join/' + token,
	'/join/' + token + '?redirect=/',
	'/join/' + token + '#redirect',
	'/join/../welcome',
	'/join/short',
	'/join/%2F' + token
])('discards an invalid continuation: %s', async (input) => {
	await expect(entryDestination(input)).resolves.toBe('/welcome');
});
