import { requireUser } from '#lib/server/entry.ts';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = (event) => {
	const user = requireUser(event);
	event.setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'same-origin' });
	return { account: { name: user.name } };
};
