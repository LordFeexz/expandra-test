import { z } from 'zod';

export const databaseUrl = z.url({ protocol: /^postgres(?:ql)?$/ }).refine((value) => {
	if (!/^postgres(?:ql)?:\/\//.test(value)) return false;
	const url = URL.parse(value);
	return Boolean(
		url?.hostname && /^\/[^/]+$/.test(url.pathname) && !url.searchParams.has('dbname')
	);
});

const authOrigin = z
	.url({ protocol: /^https?$/ })
	.refine((value) => {
		const url = URL.parse(value);
		return url?.pathname === '/' && !url.search && !url.hash && !url.username && !url.password;
	})
	.transform((value) => new URL(value).origin);

const serverEnvironment = z.object({
	DATABASE_URL: databaseUrl,
	BETTER_AUTH_SECRET: z.string().min(32),
	BETTER_AUTH_URL: authOrigin
});

export async function validateEnvironment(input: unknown) {
	const result = await serverEnvironment.safeParseAsync(input);
	if (!result.success) {
		const names = new Set(result.error.issues.map((issue) => issue.path.join('.')));
		throw new Error(`Missing or invalid server configuration: ${[...names].join(', ')}`);
	}
	return result.data;
}
