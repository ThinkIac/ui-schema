<script>
  export let surface;
  export let state = {};
  export let actionUrl = '';
  let email = '', password = '', busy = false, error = '', notice = '';

  async function act(action, values = {}) {
    busy = true; error = ''; notice = '';
    try {
      const response = await fetch(actionUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, values }) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.status >= 400) throw new Error(result.error || result.mensagem || 'Não foi possível atualizar a integração.');
      state = result.state || state; password = ''; notice = result.notice || 'Integração atualizada.';
    } catch (cause) { error = cause.message || 'Não foi possível atualizar a integração.'; }
    finally { busy = false; }
  }
  function connect() { return act('tabnews.connect', { email, password }); }
  function disconnect() { return act('tabnews.disconnect'); }
</script>

<section class="surface" aria-busy={busy}>
  <header><div><p class="eyebrow">{surface?.eyebrow || 'INTEGRAÇÃO'}</p><h2>{surface?.title || 'TabNews'}</h2><p class="muted">{surface?.description}</p></div><span>{state.connected ? 'Conectado' : 'Não conectado'}</span></header>
  {#if error}<p class="notice error" role="alert">{error}</p>{/if}{#if notice}<p class="notice" role="status">{notice}</p>{/if}
  {#if state.connected}
    <section class="card"><h3>Conta conectada</h3><p>{state.username ? `Sessão ativa para @${state.username}.` : 'Sessão ativa.'} As ferramentas e rotas da bridge já podem chamar a API v1.</p><button class="danger" on:click={disconnect} disabled={busy}>Desconectar</button></section>
  {:else}
    <section class="card"><h3>Conectar ao TabNews</h3><p>Use as mesmas credenciais do TabNews. A senha não é salva: o Runtime armazena apenas o session_id em área privada.</p><form on:submit|preventDefault={connect}><label>E-mail<input type="email" bind:value={email} autocomplete="email" required /></label><label>Senha<input type="password" bind:value={password} autocomplete="current-password" required /></label><button class="primary" disabled={busy}>{busy ? 'Conectando…' : 'Conectar'}</button></form></section>
  {/if}
  <aside><strong>Como usar:</strong> {state.tutorial || 'Abra Configurações > Integrações > TabNews e conecte a conta.'}</aside>
</section>

<style>
  .surface,.card,form{display:grid;gap:1rem}.surface{max-width:760px}.surface *{box-sizing:border-box}header{display:flex;gap:1rem;justify-content:space-between}h2,h3,p{margin:0}h2{font-size:1.35rem;letter-spacing:-.03em}.eyebrow,.muted,header>span,.card p{color:var(--tk-muted);font-size:.85rem;line-height:1.45}.eyebrow{font-size:.72rem;font-weight:700;letter-spacing:.12em;margin-bottom:.4rem}.card,aside{border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);padding:1rem}.card p{margin-top:-.5rem}label{display:grid;gap:.4rem;color:var(--tk-muted);font-size:.85rem}input{background:transparent;border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);color:var(--tk-text);font:inherit;min-height:2.55rem;padding:.6rem .7rem}button{background:transparent;border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);color:var(--tk-text);cursor:pointer;font:inherit;padding:.65rem .9rem;width:max-content}.primary{background:var(--tk-accent);border-color:var(--tk-accent);color:var(--tk-on-accent);font-weight:700}.danger{border-color:var(--tk-danger,#e87171);color:var(--tk-danger,#ff9b9b)}button:disabled{cursor:wait;opacity:.6}.notice{border-left:2px solid var(--tk-border-hi);padding:.75rem}.error{color:var(--tk-danger,#ff9b9b)}aside{color:var(--tk-muted);font-size:.85rem;line-height:1.5}@media(max-width:620px){header{flex-direction:column}button{width:100%}}
</style>
