<script lang="ts">
	import { resolve } from '$app/paths';
	import GroupForm from '#lib/components/GroupForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>Group invitation · Expandra</title>
</svelte:head>

<main class="mx-auto mt-8 grid w-full max-w-lg gap-4 px-4 sm:px-6">
	<h1 class="text-2xl font-semibold tracking-tight">Group invitation</h1>
	{#if data.invitation}
		<p class="text-lg font-medium [overflow-wrap:anywhere]">Join {data.invitation.name}?</p>
		<p class="text-secondary">You’ll see the group’s previous messages, tasks, and artifacts.</p>
		<GroupForm>
			{#snippet children(pending)}
				<input type="hidden" name="requestId" value={data.requestId} />
				<button type="submit" class="primary-button justify-self-start" disabled={pending}>
					{pending ? 'Joining…' : 'Join group'}
				</button>
			{/snippet}
		</GroupForm>
	{:else}
		<p class="text-secondary">
			This invitation is invalid, revoked, or expired. Ask a member to send a new link.
		</p>
	{/if}
	{#if form?.message}<p role="alert">{form.message}</p>{/if}
	<a href={resolve('/(workspace)/welcome')} class="secondary-button justify-self-start">
		Back to your workspace
	</a>
</main>
