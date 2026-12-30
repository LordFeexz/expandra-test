<script lang="ts">
	import { resolve } from '$app/paths';
	import GroupForm from '#lib/components/GroupForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Welcome · Expandra</title>
</svelte:head>

<main class="mx-auto mt-8 grid w-full max-w-lg gap-5 px-4 pb-8 sm:px-6">
	<h1 class="text-2xl font-semibold tracking-tight">Welcome to Expandra</h1>
	{#if data.groups.length}
		<nav aria-label="Your groups" class="flex flex-wrap gap-2">
			{#each data.groups as group (group.id)}
				<a
					class="secondary-button max-w-full [overflow-wrap:anywhere]"
					href={resolve('/(workspace)/g/[groupId]', { groupId: group.id })}
				>
					{group.name}
				</a>
			{/each}
		</nav>
	{:else}
		<p class="text-secondary">Create a private group or join from an invitation.</p>
	{/if}
	<section class="grid gap-3 rounded-xl border border-rule bg-navigation p-4">
		<h2 class="font-semibold">Create a group</h2>
		<GroupForm action="?/create">
			{#snippet children(pending)}
				<input type="hidden" name="requestId" value={data.requestId} />
				<label class="grid gap-1 text-sm">
					Group name<input class="auth-input" name="name" maxlength="80" required />
				</label>
				<button type="submit" class="primary-button justify-self-start" disabled={pending}>
					{pending ? 'Creating…' : 'Create group'}
				</button>
			{/snippet}
		</GroupForm>
	</section>
	<section class="grid gap-3 rounded-xl border border-rule bg-navigation p-4">
		<h2 class="font-semibold">Join via link</h2>
		<GroupForm action="?/join">
			{#snippet children(pending)}
				<label class="grid gap-1 text-sm">
					Invitation link<input class="auth-input" name="link" required maxlength="2048" />
				</label>
				<button type="submit" class="secondary-button justify-self-start" disabled={pending}>
					{pending ? 'Opening…' : 'Preview invitation'}
				</button>
			{/snippet}
		</GroupForm>
	</section>
	{#if form?.message}<p role="alert">{form.message}</p>{/if}
	<GroupForm action="?/signOut" retryMessage="Could not sign out. Try again.">
		{#snippet children(pending)}
			<button type="submit" class="secondary-button justify-self-start" disabled={pending}>
				{pending ? 'Signing out…' : 'Sign out'}
			</button>
		{/snippet}
	</GroupForm>
</main>
