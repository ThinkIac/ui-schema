<script>
  export let surface;
  export let state = {};
  export let actionUrl = '';
  let apiKey = '', busy = false, error = '', notice = '';
  async function act(action, values = {}) { busy = true; error = ''; notice = ''; try { const response = await fetch(actionUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, values }) }); const result = await response.json().catch(() => ({})); if (!response.ok || result.status >= 400) throw new Error(result.error || result.mensagem || 'Não foi possível atualizar a integração.'); state = result.state || state; apiKey = ''; notice = result.notice || 'Integração atualizada.'; } catch (cause) { error = cause.message || 'Não foi possível atualizar a integração.'; } finally { busy = false; } }
</script>

<section class="surface" aria-busy={busy}>
  <header><div><p class="eyebrow">{surface?.eyebrow || 'INTEGRAÇÃO'}</p><h2>{surface?.title || 'DEV Community'}</h2><p class="muted">{surface?.description}</p></div><span>{state.configured ? 'Conectado' : 'Não conectado'}</span></header>
  {#if error}<p class="notice error" role="alert">{error}</p>{/if}{#if notice}<p class="notice" role="status">{notice}</p>{/if}
  {#if state.configured}
    <section class="card"><h3>API key conectada</h3><p>As ferramentas e rotas da bridge já podem chamar a API do DEV Community.</p><button class="danger" on:click={() => act('devto.disconnect')} disabled={busy}>Desconectar</button></section>
  {:else}
    <section class="card"><h3>Conectar ao DEV Community</h3><p>Crie uma API key em dev.to/settings/extensions. Ela é armazenada somente em área privada do Runtime.</p><form on:submit|preventDefault={() => act('devto.save-key', { apiKey })}><label>API key<input type="password" bind:value={apiKey} autocomplete="off" required /></label><button class="primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar chave'}</button></form></section>
  {/if}
  <aside><strong>Como usar:</strong> {state.tutorial}</aside>
</section>

<style>.surface,.card,form{display:grid;gap:1rem}.surface{max-width:760px}.surface *{box-sizing:border-box}header{display:flex;gap:1rem;justify-content:space-between}h2,h3,p{margin:0}h2{font-size:1.35rem;letter-spacing:-.03em}.eyebrow,.muted,header>span,.card p{color:var(--tk-muted);font-size:.85rem;line-height:1.45}.eyebrow{font-size:.72rem;font-weight:700;letter-spacing:.12em;margin-bottom:.4rem}.card,aside{border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);padding:1rem}.card p{margin-top:-.5rem}label{display:grid;gap:.4rem;color:var(--tk-muted);font-size:.85rem}input{background:transparent;border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);color:var(--tk-text);font:inherit;min-height:2.55rem;padding:.6rem .7rem}button{background:transparent;border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);color:var(--tk-text);cursor:pointer;font:inherit;padding:.65rem .9rem;width:max-content}.primary{background:var(--tk-accent);border-color:var(--tk-accent);color:var(--tk-on-accent);font-weight:700}.danger{border-color:var(--tk-danger,#e87171);color:var(--tk-danger,#ff9b9b)}button:disabled{cursor:wait;opacity:.6}.notice{border-left:2px solid var(--tk-border-hi);padding:.75rem}.error{color:var(--tk-danger,#ff9b9b)}aside{color:var(--tk-muted);font-size:.85rem;line-height:1.5}@media(max-width:620px){header{flex-direction:column}button{width:100%}}</style>
