<script>
  import { onMount } from 'svelte';
  import Dialogs, { askConfirm } from '../../ui-dialogs/views/components/Dialogs.svelte';

  export let surface;
  export let state = {};
  export let actionUrl = '';

  const protectedServers = new Set(['api', 'bindings', 'builds', 'observability']);
  let server = 'api', busy = false, error = '', notice = '', catalog = null, audit = null;

  $: connections = state.connections || {};
  $: servers = state.servers || [];

  async function perform(action, values = {}) {
    busy = true; error = ''; notice = '';
    try {
      const response = await fetch(actionUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, values: { server, ...values } }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.status >= 400 || result.success === false) throw new Error('Cloudflare request failed. Check the connection and try again.');
      state = result.state || state;
      if (result.catalog) catalog = result.catalog;
      if (result.audit) audit = result.audit;
      notice = result.notice || '';
      return result;
    } catch (cause) { error = cause.message || 'Cloudflare request failed.'; return null; }
    finally { busy = false; }
  }

  async function connect() {
    // OAuth must leave the embedded Settings iframe. Open a blank tab while
    // the click still has browser user activation, then send it to Cloudflare
    // after the Runtime returns the signed authorization URL.
    const authorizationTab = window.open('about:blank', '_blank');
    const result = await perform('cloudflare.connect');
    if (!result?.authorizationUrl) {
      authorizationTab?.close();
      return;
    }
    if (authorizationTab) {
      // Keep this to a direct navigation. Assigning `opener` on an about:blank
      // popup is rejected by some embedded browsers, which leaves the reserved
      // tab blank instead of taking the user to Cloudflare.
      authorizationTab.location.href = result.authorizationUrl;
    } else {
      window.open(result.authorizationUrl, '_blank', 'noopener,noreferrer');
    }
  }
  async function disconnect() {
    if (await askConfirm(`Remove the ${server} Cloudflare connection from this Runtime?`, { title: 'Disconnect Cloudflare', confirmLabel: 'Disconnect', cancelLabel: 'Cancel', danger: true })) await perform('cloudflare.disconnect');
  }
  function callbackMessage() {
    const status = new URLSearchParams(window.location.search).get('integration_status');
    if (status === 'success') notice = 'Cloudflare is connected and ready to use.';
    if (status === 'failed') error = 'Sign-in did not finish. Authorization may have been cancelled or expired. Please try again.';
  }
  onMount(callbackMessage);
</script>

<section class="surface" aria-busy={busy}>
  <header>
    <div><p class="eyebrow">{surface.eyebrow}</p><h2>{surface.title}</h2><p class="muted">{surface.description}</p></div>
    <span>{connections.api?.connected ? 'Connected' : 'Setup required'}</span>
  </header>

  {#if error}<p class="notice error" role="alert">{error}</p>{/if}
  {#if notice}<p class="notice" role="status">{notice}</p>{/if}

  <section class="card" aria-labelledby="connection-title">
    <div><h3 id="connection-title">Official MCP connection</h3><p class="muted">Choose a service, then connect with Cloudflare OAuth. No API key is copied into ThinkIac.</p></div>
    <label>Cloudflare service
      <select bind:value={server} disabled={busy} on:change={() => { catalog = null; audit = null; }}>
        {#each servers as item}<option value={item.server}>{item.server === 'api' ? 'Full API' : item.server === 'docs' ? 'Documentation' : item.server[0].toUpperCase() + item.server.slice(1)} · {item.authentication === 'public' ? 'Public' : 'OAuth required'}</option>{/each}
      </select>
    </label>
    {#if protectedServers.has(server)}
      <div class="actions">
        <button class="primary" on:click={connect} disabled={busy}>{connections[server]?.connected ? 'Reconnect Cloudflare' : 'Connect Cloudflare'}</button>
        <button on:click={() => perform('cloudflare.refresh')} disabled={busy}>Refresh status</button>
        {#if connections[server]?.connected}<button class="danger" on:click={disconnect} disabled={busy}>Disconnect</button>{/if}
      </div>
      <p class="hint">{connections[server]?.connected ? 'This service is connected for this Runtime.' : 'Each protected Cloudflare service requires its own OAuth authorization.'}</p>
    {:else}
      <p class="hint">Documentation is public and can be explored without a login.</p>
    {/if}
  </section>

  <section class="card" aria-labelledby="tools-title">
    <div><h3 id="tools-title">Available capabilities</h3><p class="muted">Load the official tool catalog before asking an agent to call a Cloudflare capability.</p></div>
    <div class="actions"><button on:click={() => perform('cloudflare.catalog')} disabled={busy || (protectedServers.has(server) && !connections[server]?.connected)}>Load tools</button><button on:click={() => perform('cloudflare.audit')} disabled={busy}>View audit history</button></div>
    {#if catalog}
      <p class="hint">{catalog.tools?.length || 0} tools loaded{catalog.nextCursor ? '. More results are available through the Cloudflare catalog tool.' : '.'}</p>
      {#each catalog.tools || [] as tool}<details><summary>{tool.name}</summary><p>{tool.description}</p><pre>{JSON.stringify(tool.inputSchema, null, 2)}</pre></details>{/each}
    {/if}
    {#if audit}<details open><summary>Recent changes</summary><pre>{JSON.stringify(audit, null, 2)}</pre></details>{/if}
  </section>
</section>

<Dialogs />

<style>
  .surface,.card{display:grid;gap:1rem}.surface{max-width:860px}.surface *{box-sizing:border-box}header,.actions{align-items:flex-start;display:flex;gap:1rem;justify-content:space-between}h2,h3,p{margin:0}h2{font-size:1.35rem;letter-spacing:-.03em}.eyebrow{color:var(--tk-muted);font-size:.72rem;font-weight:700;letter-spacing:.12em;margin-bottom:.4rem;text-transform:uppercase}.muted,header>span,.hint{color:var(--tk-muted);font-size:.85rem;line-height:1.45}header>span{border:1px solid var(--tk-border);border-radius:999px;padding:.25rem .5rem;white-space:nowrap}.card{border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);padding:1rem}label{color:var(--tk-muted);display:grid;font-size:.85rem;gap:.4rem}select,button{background:transparent;border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);color:var(--tk-text);font:inherit;padding:.65rem .8rem}select{min-height:2.55rem;width:100%}button{cursor:pointer}button.primary{background:var(--tk-accent);border-color:var(--tk-accent);color:var(--tk-on-accent);font-weight:700}button.danger{color:var(--tk-danger,#ff9b9b)}button:disabled{cursor:wait;opacity:.6}.notice{border-left:2px solid var(--tk-border-hi);padding:.75rem}.error{color:var(--tk-danger,#ff9b9b)}details{border-top:1px solid var(--tk-border);padding-top:.75rem}summary{cursor:pointer}details p{color:var(--tk-muted);font-size:.85rem;margin:.65rem 0}pre{background:var(--tk-surface-2);border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);font-family:var(--tk-mono,monospace);font-size:.75rem;max-height:280px;overflow:auto;padding:.75rem;white-space:pre-wrap;overflow-wrap:anywhere}@media(max-width:640px){header,.actions{align-items:stretch;flex-direction:column}.actions button{width:100%}}
</style>
