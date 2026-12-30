<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Hash, Link, PanelLeft, Settings } from 'lucide-svelte';
	import GroupDialog from '#lib/components/GroupDialog.svelte';
	import GroupDrawer from '#lib/components/GroupDrawer.svelte';
	import GroupForm from '#lib/components/GroupForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let drawerOpen = $state(false);
	let invitesOpen = $state(false);
	let settingsOpen = $state(false);
	let leaveOpen = $state(false);
	let copied = $state<{ url: string; message: string } | null>(null);
	let copySeq = 0;
	afterNavigate(() => {
		const secure = location.protocol === 'https:' ? '; Secure' : '';
		document.cookie = `last_group=${data.group.id}; Path=/; Max-Age=2592000; SameSite=Lax${secure}`;
		drawerOpen = false;
		invitesOpen = false;
		settingsOpen = false;
		leaveOpen = false;
		copied = null;
		copySeq += 1;
	});

	async function copyInvite() {
		const url = data.inviteURL;
		if (!url) return;
		const attempt = ++copySeq;
		let message;
		try {
			await navigator.clipboard.writeText(url);
			message = 'Link copied.';
		} catch {
			message = 'Select the invitation link to copy it.';
		}
		if (invitesOpen && attempt === copySeq && data.inviteURL === url) copied = { url, message };
	}
</script>

<svelte:head>
	<title>{data.group.name} · Expandra</title>
</svelte:head>

<div
	class="min-h-[calc(100dvh-62px)] min-[1050px]:grid min-[1050px]:grid-cols-[248px_minmax(0,1fr)]"
>
	<aside
		class="hidden border-e border-rule bg-navigation p-4 min-[1050px]:grid min-[1050px]:content-start min-[1050px]:gap-4"
	>
		<GroupDrawer
			groups={data.groups}
			groupId={data.group.id}
			members={data.members}
			self={data.self}
		/>
	</aside>
	<main class="min-w-0">
		<header class="flex min-h-[62px] items-center gap-2 border-b border-rule px-3 sm:px-5">
			<GroupDialog
				bind:open={drawerOpen}
				drawer
				title="Group navigation"
				description="Switch groups or view this room’s members."
				triggerClass="secondary-button size-11 p-0 min-[1050px]:hidden"
			>
				{#snippet trigger()}
					<PanelLeft size={18} aria-hidden="true" /><span class="sr-only">Open group drawer</span>
				{/snippet}
				<GroupDrawer
					groups={data.groups}
					groupId={data.group.id}
					members={data.members}
					self={data.self}
					onNavigate={() => (drawerOpen = false)}
				/>
			</GroupDialog>
			<div class="flex min-w-0 flex-1 items-center gap-2">
				<Hash size={18} class="shrink-0 text-secondary" aria-hidden="true" />
				<h1 class="truncate text-base font-semibold sm:text-lg" title={data.group.name}>
					{data.group.name}
				</h1>
			</div>
			<GroupDialog
				bind:open={
					() => invitesOpen,
					(open) => {
						invitesOpen = open;
						if (!open) {
							copied = null;
							copySeq += 1;
						}
					}
				}
				title={'Invite to ' + data.group.name}
				description="Anyone with a valid link can join and view the group’s history."
				triggerClass="secondary-button size-11 p-0 sm:w-auto sm:gap-2 sm:px-3"
			>
				{#snippet trigger()}
					<Link size={18} aria-hidden="true" /><span class="sr-only sm:not-sr-only">
						Invite members
					</span>
				{/snippet}
				{#if data.inviteURL && data.invitation}
					<label class="grid min-w-0 gap-1 text-sm">
						Invitation link<input class="auth-input" readonly value={data.inviteURL} />
					</label>
					<p class="text-sm text-secondary">
						Expires {new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(
							new Date(data.invitation.expiresAt)
						)} (UTC).
					</p>
					<button type="button" onclick={copyInvite} class="primary-button justify-self-start">
						Copy link
					</button>
				{:else}
					<p class="text-sm text-secondary">New links are valid for seven days.</p>
				{/if}
				<GroupForm action="?/rotate">
					{#snippet children(pending)}
						<input type="hidden" name="requestId" value={data.requestId} />
						<button type="submit" class="secondary-button justify-self-start" disabled={pending}>
							{pending
								? 'Creating link…'
								: data.invitation
									? 'Revoke and replace'
									: 'Create invitation link'}
						</button>
					{/snippet}
				</GroupForm>
				{#if data.invitation}
					<GroupForm action="?/revoke">
						{#snippet children(pending)}
							<input type="hidden" name="invitationId" value={data.invitation?.id} />
							<button type="submit" class="secondary-button justify-self-start" disabled={pending}>
								{pending ? 'Revoking…' : 'Revoke link'}
							</button>
						{/snippet}
					</GroupForm>
				{/if}
				{#if form?.section === 'invite' && form.message}<p role="alert">{form.message}</p>{/if}
				<p class="text-sm empty:-mt-4" role="status">
					{#if copied?.url === data.inviteURL}
						{copied?.message}
					{:else if form?.section === 'invite' && form.saved && data.inviteURL}
						Link ready to copy.
					{:else if form?.section === 'invite' && form.revoked && !data.inviteURL}
						Link revoked.
					{/if}
				</p>
			</GroupDialog>
			<GroupDialog
				bind:open={settingsOpen}
				title="Group settings"
				description="Members can rename the room or leave it."
				triggerClass="secondary-button size-11 p-0"
			>
				{#snippet trigger()}
					<Settings size={18} aria-hidden="true" /><span class="sr-only">Group settings</span>
				{/snippet}
				<GroupForm action="?/rename">
					{#snippet children(pending)}
						<input type="hidden" name="version" value={data.group.version} />
						<label class="grid gap-1 text-sm">
							Group name<input
								name="name"
								class="auth-input"
								value={data.group.name}
								maxlength="80"
								required
							/>
						</label>
						<button type="submit" class="primary-button justify-self-start" disabled={pending}>
							{pending ? 'Saving…' : 'Save group name'}
						</button>
					{/snippet}
				</GroupForm>
				{#if form?.section === 'settings'}
					{#if form.message}<p role="alert">{form.message}</p>{:else if form.saved}<p
							class="text-sm"
							role="status"
						>
							Group name saved.
						</p>{/if}
				{/if}
				<GroupDialog
					bind:open={leaveOpen}
					title="Leave this group?"
					description="You’ll need a new invitation to return."
				>
					{#snippet trigger()}Leave group{/snippet}
					<GroupForm action="?/leave">
						{#snippet children(pending)}
							<button type="submit" class="secondary-button justify-self-start" disabled={pending}>
								{pending ? 'Leaving…' : 'Confirm leave'}
							</button>
						{/snippet}
					</GroupForm>
					{#if form?.section === 'leave' && form.message}<p role="alert">{form.message}</p>{/if}
				</GroupDialog>
				<a
					href="{resolve('/(workspace)/welcome')}?new=1"
					class="secondary-button justify-self-start"
				>
					Your workspace
				</a>
			</GroupDialog>
		</header>
		<section class="mx-auto max-w-lg px-5 py-16 text-center">
			<h2 class="font-semibold">No messages yet</h2>
			<p class="mt-2 text-sm text-secondary">Invite the people you’ll work with in this room.</p>
		</section>
	</main>
</div>
