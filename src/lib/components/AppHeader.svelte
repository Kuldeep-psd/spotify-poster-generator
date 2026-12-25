<script>
    export let active = 'studio';
</script>

<header class="app-header">
    <div class="header-content">
        <div class="brand">
            <a href="/" aria-label="Spotify Poster Generator studio">Spotify Poster Generator</a>
        </div>
        <nav aria-label="Main navigation">
            <a href="/" aria-current={active === 'studio' ? 'page' : undefined}>Studio</a>
            <a href="/info" aria-current={active === 'info' ? 'page' : undefined}>Info</a>
        </nav>
    </div>
</header>

<style>
    .app-header { flex-shrink: 0; width: 100%; padding: 20px 32px 0; }
    .header-content { display: flex; align-items: center; justify-content: space-between; gap: 24px; width: 100%; max-width: 1360px; margin-inline: auto; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
    .brand { min-width: 0; margin: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 21px; font-weight: 650; letter-spacing: -.045em; line-height: 1.2; font-optical-sizing: auto; }
    .brand a { display: flex; align-items: center; min-height: 44px; }
    a { color: var(--text); text-decoration: none; border-radius: 3px; }
    nav { display: flex; align-items: center; flex-shrink: 0; gap: 20px; }
    nav a { position: relative; display: inline-flex; align-items: center; justify-content: center; min-height: 44px; min-width: 32px; color: var(--text-muted); font-size: 13px; font-weight: 500; transition: color .16s ease; }
    nav a:hover, nav a[aria-current='page'] { color: var(--text); }
    nav a[aria-current='page']::after { content: ''; position: absolute; bottom: 5px; inset-inline: 0; height: 1px; background: var(--text); }
    @media (max-width: 680px) {
        .app-header { padding: max(16px, env(safe-area-inset-top)) 20px 0; }
        .header-content { gap: 12px; padding-bottom: 12px; }
        .brand { font-size: 17px; letter-spacing: -.04em; }
        nav { gap: 8px; }
        nav a { min-width: 44px; font-size: 12px; }
        nav a[aria-current='page']::after { inset-inline: 6px; }
    }
    @media (max-width: 360px) {
        .app-header { padding-inline: 16px; }
        .brand { font-size: 16px; }
    }
    @media (max-height: 650px) {
        .app-header { padding-top: max(12px, env(safe-area-inset-top)); }
        .header-content { padding-bottom: 10px; }
    }
    @media (prefers-reduced-motion: reduce) { nav a { transition: none; } }
</style>
