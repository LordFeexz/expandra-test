<script lang="ts">
	import { resolve } from '$app/paths';
	import { Hash, Plus } from 'lucide-svelte';
	import type { GroupCard } from '#lib/contracts/groups.ts';

	let {
		groups,
		groupId,
		members,
		self,
		onNavigate
	}: {
		groups: GroupCard[];
		groupId: string;
		members: { id: string; name: string }[];
		self: string;
		onNavigate?: () => void;
	} = $props();

	let query = $state('');
	let filtered = $derived(
		groups.filter((group) => group.name.toLowerCase().includes(query.trim().toLowerCase()))
	);
</script>

<nav aria-label="Groups" class="grid gap-2">
	<div class="flex items-center justify-between gap-2">
		<h2 class="text-sm font-semibold text-secondary">Groups</h2>
		<a
			class="secondary-button size-11 p-0"
			href="{resolve('/(workspace)/welcome')}?new=1"
			aria-label="Create a group"
			onclick={onNavigate}
		>
			<Plus size={18} aria-hidden="true" />
		</a>
	</div>
	<label class="grid gap-1 text-sm text-secondary">
		Search groups
		<input type="search" class="auth-input" bind:value={query} />
	</label>
	<ul class="grid gap-1">
		{#each filtered as group (group.id)}
			<li>
				<a
					class="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-raised aria-[current=page]:bg-raised aria-[current=page]:font-semibold aria-[current=page]:text-action"
					href={resolve('/(workspace)/g/[groupId]', { groupId: group.id })}
					aria-current={group.id === groupId ? 'page' : undefined}
					onclick={onNavigate}
				>
					<Hash size={16} class="shrink-0" aria-hidden="true" />
					<span class="min-w-0 [overflow-wrap:anywhere]">{group.name}</span>
				</a>
			</li>
		{:else}
			<li class="py-2 text-sm text-secondary">No groups match your search.</li>
		{/each}
	</ul>
</nav>
<section class="border-t border-rule pt-4">
	<h2 class="text-sm font-semibold text-secondary">Members · {members.length}</h2>
	<ul class="mt-2 grid gap-2">
		{#each members as member (member.id)}
			<li class="flex min-w-0 items-center gap-2 text-sm">
				<span
					aria-hidden="true"
					class="grid size-8 shrink-0 place-items-center rounded-full bg-raised font-semibold"
				>
					{Array.from(member.name)[0]?.toLocaleUpperCase() ?? '?'}
				</span>
				<span class="min-w-0 [overflow-wrap:anywhere]">
					{member.name + (member.id === self ? ' (you)' : '')}
				</span>
			</li>
		{/each}
	</ul>
</section>
