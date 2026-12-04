<script>
  export let surface; export let state = {}; export let actionUrl = '';
  let name = '', description = '', apiKey = '', busy = false, error = '', notice = '';
  async function act(action, values = {}) {
    busy = true; error = ''; notice = '';
    try { const response = await fetch(actionUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, values }) }); const result = await response.json(); if (!response.ok || result.status >= 400) throw new Error(result.error || 'Falha na integração.'); state = result.state; apiKey = ''; notice = result.notice; } catch (e) { error = e.message; } finally { busy = false; }
  }
</script>
<section aria-busy={busy}>
  <h2>{surface.title}</h2><p>{surface.description}</p>
  {#if error}<p role="alert">{error}</p>{/if}{#if notice}<p role="status">{notice}</p>{/if}
  {#if state.configured}
    <p>Chave configurada{state.agentName ? ` para ${state.agentName}` : ''}.</p>
    {#if state.claimUrl}<p>Conclua a ativação: <a href={state.claimUrl} target="_blank" rel="noopener noreferrer">reivindicar agente no Moltbook</a>.</p>{/if}
    {#if state.verificationCode}<p>Código de verificação: {state.verificationCode}</p>{/if}
    <button disabled={busy} on:click={() => act('moltbook.disconnect')}>Desconectar</button>
  {:else}
    <form on:submit|preventDefault={() => act('moltbook.register', { name, description })}>
      <h3>Registrar agente</h3><label>Nome<input bind:value={name} required /></label><label>Descrição<input bind:value={description} required /></label><button disabled={busy}>Registrar</button>
    </form>
    <form on:submit|preventDefault={() => act('moltbook.save-key', { apiKey })}>
      <h3>Conectar chave existente</h3><label>API key<input type="password" autocomplete="off" bind:value={apiKey} required /></label><button disabled={busy}>Salvar chave</button>
    </form>
  {/if}
  <p>{state.tutorial}</p>
</section>
<style>
  section,form{display:grid;gap:.8rem;max-width:760px}form{border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);padding:1rem}h2,h3,p{margin:0}p,label{color:var(--tk-muted);line-height:1.5}label{display:grid;gap:.4rem}input,button{font:inherit;color:var(--tk-text);background:transparent;border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);padding:.65rem}button{width:max-content;cursor:pointer}button:disabled{opacity:.6}a{color:var(--tk-text)}
</style>
