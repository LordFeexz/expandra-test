import { defineParams } from '@sveltejs/kit/params';

export const params = defineParams({
	authMode: (value) => (value === 'login' || value === 'signup' ? value : undefined)
});
