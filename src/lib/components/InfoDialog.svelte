<script>
    import { onMount } from 'svelte';

    export let open = false;
    export let title = 'Info';

    let dialog;
    let mounted = false;

    function closeDialog() {
        open = false;
    }

    function closeOnBackdrop(event) {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) {
            closeDialog();
        }
    }

    function handleCancel(event) {
        event.preventDefault();
        closeDialog();
    }

    onMount(() => {
        mounted = true;
        return () => {
            mounted = false;
            if (dialog?.open) dialog.close();
        };
    });

    $: if (mounted && dialog) {
        if (open && !dialog.open) dialog.showModal();
        else if (!open && dialog.open) dialog.close();
    }
</script>

<dialog bind:this={dialog} aria-label={title} on:click={closeOnBackdrop} on:cancel={handleCancel} on:close={() => open = dialog.open}>
    <header>
        <h2>{title}</h2>
        <button class="close" type="button" on:click={closeDialog} aria-label={`Close ${title}`}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" /></svg>
        </button>
    </header>
    <div class="dialog-body"><slot /></div>
</dialog>

<style>
    dialog { box-sizing: border-box; width: calc(100% - 32px); max-width: 720px; max-height: min(720px, calc(100dvh - 32px)); padding: 0; border: 1px solid var(--control); border-radius: 14px; color: var(--text-secondary); background: var(--surface-raised); box-shadow: 0 20px 60px #0005; overflow: hidden; }
    dialog[open] { display: flex; flex-direction: column; }
    dialog::backdrop { background: #0008; }
    header { display: flex; flex-shrink: 0; align-items: center; justify-content: space-between; gap: 16px; padding: 14px 16px 14px 28px; }
    h2 { margin: 0; color: var(--text); font-size: 20px; font-weight: 600; line-height: 1.35; letter-spacing: -.3px; overflow-wrap: anywhere; }
    .close { display: grid; place-items: center; flex-shrink: 0; width: 44px; height: 44px; min-height: 44px; padding: 0; border: 0; border-radius: 8px; color: var(--text-secondary); background: transparent; cursor: pointer; transition: color 150ms ease, background-color 150ms ease; }
    .close:hover { color: var(--text); background: var(--line); }
    .close:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
    .dialog-body { min-height: 0; padding: 8px 28px 28px; overflow: auto; overscroll-behavior: contain; scrollbar-gutter: stable; scrollbar-color: var(--text-muted) var(--surface-raised); font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; }
    @media (max-width: 480px) { header { padding-left: 20px; } .dialog-body { padding: 8px 20px 24px; } }
    @media (prefers-reduced-motion: reduce) { .close { transition: none; } }
</style>
