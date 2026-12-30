import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import { databaseUrl } from '../env';

const url = await databaseUrl.safeParseAsync(process.env.DATABASE_URL);
if (!url.success) throw new Error('Missing or invalid DATABASE_URL');

const client = postgres(url.data, { max: 1, onnotice: () => {} });
try {
	await migrate(drizzle(client), { migrationsFolder: './drizzle' });
} catch {
	throw new Error('Database migration failed. Check the database and migration state.');
} finally {
	await client.end();
}
