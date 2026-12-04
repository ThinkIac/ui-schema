<script>
  import { onMount } from 'svelte';

  export let surface;
  export let state = {};
  export let actionUrl = '';

  let appId = '', appSecret = '', verifyToken = '', apiVersion = 'v25.0';
  let busy = false, error = '', notice = '';
  $: if (state?.app) { appId = state.app.appId || ''; apiVersion = state.app.apiVersion || 'v25.0'; }

  async function save() {
    busy = true; error = ''; notice = '';
    try {
      const response = await fetch(actionUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'instagram.save-app', values: { appId, appSecret, verifyToken, apiVersion } }) });
      const result = await response.json();
      if (!response.ok || result.status >= 400) throw new Error(result.message || result.error || 'Could not save the configuration.');
      state = result.state || state; appSecret = ''; verifyToken = ''; notice = result.notice || 'Configuration saved.';
    } catch (cause) { error = cause.message || 'Could not save the configuration.'; }
    finally { busy = false; }
  }
  async function connect() {
    busy = true; error = ''; notice = '';
    try {
      const response = await fetch('/instagram-suite/oauth/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const result = await response.json();
      if (!response.ok || result.status >= 400 || !result.authorizationUrl) throw new Error(result.message || 'Could not start the connection.');
      window.open(result.authorizationUrl, 'instagram-oauth', 'popup=yes,width=560,height=720');
    } catch (cause) { error = cause.message || 'Could not start the connection.'; }
    finally { busy = false; }
  }
  async function refresh() {
    try {
      const response = await fetch(`${actionUrl.replace(/\/action(?:\?.*)?$/, '/view')}`);
      const result = await response.json(); if (result.state) state = result.state;
    } catch { /* Keep the last safe state on screen. */ }
  }
  onMount(() => {
    const receive = event => { if (event.origin === window.location.origin && event.data?.type === 'instagram-suite-oauth') { notice = event.data.status === 'connected' ? 'Account connected.' : 'The connection was not completed.'; refresh(); } };
    window.addEventListener('message', receive); return () => window.removeEventListener('message', receive);
  });
</script>

<section class="surface" aria-busy={busy}>
  <header><div><p class="eyebrow">{surface?.eyebrow || 'META INTEGRATION'}</p><h2>{surface?.title || 'Instagram Bridge'}</h2><p class="muted">{surface?.description}</p></div><span>{state.app?.configured ? 'App configured' : 'Configuration required'}</span></header>
  {#if error}<p class="notice error" role="alert">{error}</p>{/if}{#if notice}<p class="notice" role="status">{notice}</p>{/if}
  <section class="card"><h3>1. Configure your Meta App</h3><p>Use an App you manage. Credentials remain only in this Runtime.</p><form on:submit|preventDefault={save}>
    <label>App ID<input bind:value={appId} required inputmode="numeric" /></label>
    <label>App Secret<input type="password" bind:value={appSecret} placeholder={state.app?.hasAppSecret ? 'Already saved. Enter a value only to replace it.' : ''} autocomplete="new-password" /></label>
    <label>Verify Token <small>Optional for OAuth; required to validate webhooks.</small><input type="password" bind:value={verifyToken} placeholder={state.app?.hasVerifyToken ? 'Already saved. Enter a value only to replace it.' : ''} autocomplete="new-password" /></label>
    <label>Graph API version<input bind:value={apiVersion} pattern="v[0-9]+\\.[0-9]+" /></label>
    <footer><button class="primary" disabled={busy}>Save Meta App</button></footer>
  </form>
  <p class="links"><a href="https://developers.facebook.com/apps/" target="_blank" rel="noreferrer">Open Meta for Developers</a><a href="https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login" target="_blank" rel="noreferrer">Instagram Login guide</a></p>
  </section>
  <section class="card"><h3>2. Register the callback URL</h3><p>In your App's Instagram Login product, add this exact URL as a valid OAuth redirect URI.</p><code>{state.callbackUrl || 'Configure APP_URL to generate the public URL.'}</code></section>
  <section class="card"><h3>3. Connect a professional account</h3><p>You will be taken to the official Instagram authorization screen. No token is shown here.</p><button class="primary" disabled={busy || !state.app?.configured} on:click={connect}>Connect account</button>
    {#if !state.app?.configured}<p class="hint">Save the App ID and App Secret before connecting.</p>{/if}
    {#if state.accounts?.length}<ul>{#each state.accounts as account}<li><strong>{account.id}</strong><span>{account.instagramBusinessAccountId ? 'Connected' : 'Pending'}</span></li>{/each}</ul>{/if}
  </section>
</section>

<style>
  .surface,.card,form{display:grid;gap:1rem}.surface{max-width:760px}.surface *{box-sizing:border-box}header{display:flex;gap:1rem;justify-content:space-between}h2,h3,p{margin:0}h2{font-size:1.35rem;letter-spacing:-.03em}.eyebrow{color:var(--tk-muted);font-size:.72rem;font-weight:700;letter-spacing:.12em;margin-bottom:.4rem}.muted,header>span,.card p,.hint,label small{color:var(--tk-muted);font-size:.85rem;line-height:1.45}.card{border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);padding:1rem}.card>p{margin-top:-.45rem}form{grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--tk-border);padding-top:1rem}label{color:var(--tk-muted);display:grid;font-size:.85rem;gap:.4rem}input{background:transparent;border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);color:var(--tk-text);font:inherit;min-height:2.55rem;padding:.6rem .7rem;width:100%}input:focus{background:var(--tk-surface);border-color:var(--tk-border-hi);outline:2px solid var(--tk-border);outline-offset:1px}footer{display:flex;grid-column:1/-1;justify-content:flex-end}button{background:transparent;border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);color:var(--tk-text);cursor:pointer;font:inherit;padding:.65rem .9rem}button.primary{background:var(--tk-accent);border-color:var(--tk-accent);color:var(--tk-on-accent);font-weight:700}button:disabled{cursor:wait;opacity:.6}.links{display:flex;flex-wrap:wrap;gap:1rem}.links a{color:var(--tk-text);text-underline-offset:3px}code{background:var(--tk-surface-2);border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);display:block;font-family:var(--tk-mono);overflow-wrap:anywhere;padding:.7rem}.notice{border-left:2px solid var(--tk-border-hi);padding:.75rem}.error{color:var(--tk-danger,#ff9b9b)}ul{display:grid;gap:.5rem;list-style:none;margin:0;padding:0}li{align-items:center;border-top:1px solid var(--tk-border);display:flex;justify-content:space-between;padding-top:.65rem}li span{color:var(--tk-muted);font-size:.85rem}@media(max-width:620px){header{flex-direction:column}form{grid-template-columns:1fr}footer button{width:100%}}
</style>
