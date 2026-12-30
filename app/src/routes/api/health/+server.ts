import { json } from '@sveltejs/kit';
import { sql } from 'drizzle-orm';
import { db } from '#lib/server/db/index.ts';

const headers = { 'cache-control': 'no-store' };

export async function GET() {
	try {
		await db.execute(sql`select 1`);
		return json({ data: { status: 'ok' } }, { headers });
	} catch {
		return json(
			{ error: { code: 'DATABASE_UNAVAILABLE', message: 'Database unavailable' } },
			{ status: 503, headers }
		);
	}
}
