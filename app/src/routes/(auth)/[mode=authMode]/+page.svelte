<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { untrack } from 'svelte';
	import Brand from '#lib/components/Brand.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let pending = $state(false);
	let retryMessage = $state('');
	let email = $state(untrack(() => form?.email ?? ''));
	let name = $state(untrack(() => form?.name ?? ''));
	let password = $state('');
	let signup = $derived(data.mode === 'signup');
	let title = $derived(signup ? 'Create account' : 'Sign in');
	let query = $derived(
		data.next === '/welcome' ? '' : (`?${new URLSearchParams({ next: data.next })}` as const)
	);
</script>

<svelte:head>
	<title>{title} · Expandra</title>
</svelte:head>

<main class="grid min-h-dvh place-items-center p-4 sm:p-8">
	<section class="w-full max-w-sm rounded-xl border border-rule bg-navigation p-6 sm:p-8">
		<header class="mb-6">
			<Brand />
			<h1 class="mt-5 text-2xl font-semibold tracking-tight">{title}</h1>
			<p class="mt-2 text-sm text-secondary">
				{data.next === '/welcome'
					? 'Private group chat and shared work.'
					: 'Continue to your group invitation after signing in.'}
			</p>
		</header>

		<form
			method="POST"
			aria-busy={pending}
			class="grid gap-4"
			{@attach enhance(() => {
				pending = true;
				retryMessage = '';
				return async ({ result, update }) => {
					try {
						if (result.type === 'error') {
							retryMessage = 'Could not reach the account service. Try again.';
						} else {
							await update({ reset: false });
						}
					} finally {
						pending = false;
					}
				};
			})}
		>
			{#if signup}
				<label class="grid gap-1.5 text-sm font-medium">
					Display name
					<input
						class="auth-input"
						name="name"
						bind:value={name}
						autocomplete="name"
						maxlength="80"
						required
					/>
				</label>
			{/if}
			<label class="grid gap-1.5 text-sm font-medium">
				Email
				<input
					class="auth-input"
					type="email"
					name="email"
					bind:value={email}
					autocomplete="email"
					maxlength="254"
					required
				/>
			</label>
			<label class="grid gap-1.5 text-sm font-medium">
				Password
				<input
					class="auth-input"
					type="password"
					name="password"
					bind:value={password}
					autocomplete={signup ? 'new-password' : 'current-password'}
					minlength={signup ? 8 : undefined}
					maxlength="128"
					required
				/>
			</label>
			{#if retryMessage || form?.message}
				<p class="rounded-lg border border-rule bg-raised px-3 py-2 text-sm" role="alert">
					{retryMessage || form?.message}
				</p>
			{/if}
			<button class="primary-button" type="submit" disabled={pending}>
				{pending ? (signup ? 'Creating account…' : 'Signing in…') : title}
			</button>
		</form>

		<footer class="mt-4 flex flex-wrap items-center gap-x-2 text-sm text-secondary">
			{signup ? 'Already have an account?' : 'New to Expandra?'}
			<a
				class="inline-flex min-h-11 items-center font-medium text-action underline underline-offset-4 hover:decoration-2"
				href="{resolve('/(auth)/[mode=authMode]', { mode: signup ? 'login' : 'signup' })}{query}"
			>
				{signup ? 'Sign in' : 'Create account'}
			</a>
		</footer>
	</section>
</main>
