import { dev } from '$app/env';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

export let db: ReturnType<typeof drizzle<typeof schema>>;

export function initializeDatabase(url: string) {
	const client = postgres(url);
	db = drizzle(client, { schema });
	if (!dev) {
		process.once('sveltekit:shutdown', () => {
			void client.end({ timeout: 5 }).catch(() => {
				console.error('Failed to close the database connection pool');
			});
		});
	}
}
