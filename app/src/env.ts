import { defineEnvVars } from '@sveltejs/kit/env';

const runtimeValue = (value: string | undefined) => value;

export const variables = defineEnvVars({
	DATABASE_URL: { schema: runtimeValue },
	BETTER_AUTH_URL: { schema: runtimeValue },
	BETTER_AUTH_SECRET: { schema: runtimeValue }
});
