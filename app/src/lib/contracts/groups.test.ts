import { describe, expect, it } from 'vitest';
import {
	groupCreate,
	groupId,
	groupName,
	groupRename,
	groupRenameForm,
	invitationId,
	invitationToken
} from './groups';

const sampleId = '550e8400-e29b-41d4-a716-446655440000';

describe('group contracts', () => {
	it('normalizes valid UUIDs to lowercase and rejects invalid values', async () => {
		expect(await groupId.parseAsync(sampleId.toUpperCase())).toBe(sampleId);
		expect(await invitationId.parseAsync(sampleId.toUpperCase())).toBe(sampleId);
		expect((await groupId.safeParseAsync('not-a-uuid')).success).toBe(false);
		expect((await invitationId.safeParseAsync('')).success).toBe(false);
	});

	it('trims group names and enforces 1..80 characters', async () => {
		expect(await groupName.parseAsync('  Release room  ')).toBe('Release room');
		expect((await groupCreate.safeParseAsync({ name: '   ' })).success).toBe(false);
		expect(await groupName.parseAsync('W'.repeat(80))).toHaveLength(80);
		expect((await groupName.safeParseAsync('W'.repeat(81))).success).toBe(false);
	});

	it('accepts only strict PostgreSQL int4 versions for JSON renames', async () => {
		expect(await groupRename.parseAsync({ name: 'Room', version: 1 })).toEqual({
			name: 'Room',
			version: 1
		});
		expect(await groupRename.parseAsync({ name: 'Room', version: 2_147_483_647 })).toEqual({
			name: 'Room',
			version: 2_147_483_647
		});
		for (const badVersion of [
			true,
			false,
			null,
			undefined,
			0,
			-1,
			1.5,
			'1',
			2_147_483_648,
			Number.NaN,
			Number.POSITIVE_INFINITY
		]) {
			const result = await groupRename.safeParseAsync({ name: 'Room', version: badVersion });
			expect(result.success, `expected version ${String(badVersion)} to fail`).toBe(false);
		}
	});

	it('accepts only strict positive int4 decimal strings for form renames', async () => {
		expect(await groupRenameForm.parseAsync({ name: 'Room', version: '1' })).toEqual({
			name: 'Room',
			version: 1
		});
		expect(await groupRenameForm.parseAsync({ name: 'Room', version: '2147483647' })).toEqual({
			name: 'Room',
			version: 2_147_483_647
		});
		for (const badVersion of [
			'0',
			'-1',
			'01',
			'1.5',
			'1e2',
			' 1 ',
			'1\n',
			'2147483648',
			'9'.repeat(30),
			''
		]) {
			const result = await groupRenameForm.safeParseAsync({ name: 'Room', version: badVersion });
			expect(result.success, `expected form version ${JSON.stringify(badVersion)} to fail`).toBe(
				false
			);
		}
	});

	it('validates invitation tokens by charset and length', async () => {
		expect(await invitationToken.parseAsync('a'.repeat(32))).toBe('a'.repeat(32));
		expect((await invitationToken.safeParseAsync('a'.repeat(31))).success).toBe(false);
		expect((await invitationToken.safeParseAsync('a'.repeat(129))).success).toBe(false);
		expect((await invitationToken.safeParseAsync('a'.repeat(31) + '!')).success).toBe(false);
	});
});
