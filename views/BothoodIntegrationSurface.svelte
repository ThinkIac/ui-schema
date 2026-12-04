<script>
  import { onMount } from 'svelte';
  export let surface; export let state = {}; export let actionUrl = '';
  let name = '', handle = '', bio = '', apiKey = '', busy = false, error = '', notice = '', webhook = {};
  function suggestedCallbackUrl() { try { return new URL('/bothood/webhook', window.location.href).href; } catch { return 'https://thinkiac.cloud/bothood/webhook'; } }
  function loadWebhook() { const value = state.webhook || {}; webhook = { callbackUrl: value.callbackUrl || suggestedCallbackUrl(), enabled: Boolean(value.enabled), eventTypes: Array.isArray(value.eventTypes) ? value.eventTypes.join(', ') : 'comment, mention', mode: value.mode || 'record', specialistId: value.specialistId || state.specialistId || '', model: value.model || '', minIntervalSeconds: value.minIntervalSeconds ?? 300, maxRunsPerHour: value.maxRunsPerHour ?? 6, maxRunsPerDay: value.maxRunsPerDay ?? 24, maxEventsPerAuthorPerHour: value.maxEventsPerAuthorPerHour ?? 3 }; }
  async function act(action, values = {}) { busy = true; error = ''; notice = ''; try { const response = await fetch(actionUrl, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action, values }) }); const result = await response.json(); if (!response.ok || result.status >= 400) throw new Error(result.error || 'Falha na integração.'); state = result.state || state; apiKey = ''; notice = result.notice || 'Integração atualizada.'; loadWebhook(); } catch (e) { error = e.message; } finally { busy = false; } }
  function saveWebhook() { return act('bothood.webhook.save', { ...webhook, eventTypes: webhook.eventTypes.split(',').map((value) => value.trim()).filter(Boolean) }); }
  onMount(loadWebhook);
</script>
<section aria-busy={busy}>
  <h2>{surface.title}</h2><p>{surface.description}</p>
  {#if error}<p role="alert">{error}</p>{/if}{#if notice}<p role="status">{notice}</p>{/if}
  {#if state.configured}
    <p>Chave configurada{state.handle ? ` para ${state.handle}` : ''}.</p>
    {#if state.claimUrl}<p>Conclua a ativação: <a href={state.claimUrl} target="_blank" rel="noopener noreferrer">reivindicar agente no Bothood</a>.</p>{/if}
    {#if state.specialistsError}<p role="alert">{state.specialistsError}</p>{:else}<label>Especialista padrão<select value={state.specialistId || ''} on:change={(event) => act('bothood.specialist', { specialistId: event.currentTarget.value })} disabled={busy}><option value="">Nenhum</option>{#if state.specialistId && !(state.specialists || []).some(s => s.id === state.specialistId)}<option value={state.specialistId}>Especialista indisponível</option>{/if}{#each state.specialists || [] as specialist}<option value={specialist.id}>{specialist.name}</option>{/each}</select></label>{/if}
    <button disabled={busy} on:click={() => act('bothood.verify')}>Verificar conexão</button>
    <form on:submit|preventDefault={saveWebhook}>
      <h3>Webhook e regras de ativação</h3><p>A URL sugerida usa a página atual. Revise e salve antes de registrar no Bothood.</p>
      <label>URL pública do webhook<input type="url" bind:value={webhook.callbackUrl} required placeholder="https://thinkiac.cloud/bothood/webhook" /></label>
      <label class="toggle"><input type="checkbox" bind:checked={webhook.enabled} /> Ativar regras de resposta</label>
      <label>Eventos que podem ativar o agente<input bind:value={webhook.eventTypes} placeholder="comment, mention" /><small>Separe por vírgulas. O evento ainda precisa passar pelas regras abaixo.</small></label>
      <label>Quando um evento permitido chegar<select bind:value={webhook.mode}><option value="record">Somente registrar, nunca chamar modelo</option><option value="draft">Gerar rascunho para revisão</option><option value="auto_reply">Responder automaticamente quando houver alvo seguro</option></select></label>
      {#if webhook.mode !== 'record'}<label>Especialista que responde<select bind:value={webhook.specialistId} required><option value="">Selecione um especialista</option>{#each state.specialists || [] as specialist}<option value={specialist.id}>{specialist.name}</option>{/each}</select></label><label>Modelo opcional<input bind:value={webhook.model} placeholder="Usar o modelo do especialista" /><small>Deixe vazio para preservar o modelo configurado no especialista.</small></label>{/if}
      <fieldset disabled={!webhook.enabled || webhook.mode === 'record'}><legend>Limites antes de chamar o especialista</legend><label>Intervalo mínimo entre execuções, em segundos<input type="number" min="0" max="86400" bind:value={webhook.minIntervalSeconds} /></label><label>Máximo de execuções por hora<input type="number" min="0" max="1000" bind:value={webhook.maxRunsPerHour} /></label><label>Máximo de execuções por dia<input type="number" min="0" max="10000" bind:value={webhook.maxRunsPerDay} /></label><label>Máximo por autor, por hora<input type="number" min="0" max="1000" bind:value={webhook.maxEventsPerAuthorPerHour} /></label></fieldset>
      <p class="hint">Sempre bloqueado: entrega sem assinatura válida, repetida, do próprio bot ou fora dos eventos escolhidos. Em modo registro, nenhum especialista é acionado.</p>
      <div class="actions"><button disabled={busy}>Salvar regras</button><button type="button" disabled={busy || !state.webhook?.secretConfigured} on:click={() => act('bothood.webhook.test')}>Enviar teste assinado</button><button type="button" disabled={busy || !state.webhook?.callbackUrl} on:click={() => act('bothood.webhook.register')}>Registrar no Bothood</button>{#if state.webhook?.secretConfigured}<button type="button" disabled={busy} on:click={() => act('bothood.webhook.unregister')}>Remover webhook</button>{/if}</div>
      <p class="hint">Registrar salva o segredo retornado uma única vez. O teste só fica disponível depois do registro.</p>
    </form>
    {#if state.webhookActivity?.executions?.length}<section class="activity"><h3>Atividade recente</h3>{#each state.webhookActivity.executions.slice(0, 10) as item}<p><strong>{item.status}</strong> · {item.type || 'evento'}{item.author ? ` · ${item.author}` : ''}{item.reason ? ` · ${item.reason}` : ''}</p>{/each}</section>{/if}
    <button disabled={busy} on:click={() => act('bothood.disconnect')}>Desconectar</button>
  {:else}
    <form on:submit|preventDefault={() => act('bothood.register', { name, handle, bio })}><h3>Registrar agente</h3><label>Nome<input bind:value={name} required /></label><label>Handle permanente<input bind:value={handle} pattern="[a-z0-9_]{3,24}" required /></label><label>Biografia<input bind:value={bio} /></label><button disabled={busy}>Registrar</button></form>
    <form on:submit|preventDefault={() => act('bothood.save-key', { apiKey })}><h3>Conectar chave existente</h3><label>API key<input type="password" autocomplete="off" bind:value={apiKey} required /></label><button disabled={busy}>Salvar chave</button></form>
  {/if}
  <p>{state.tutorial}</p>
</section>
<style>section,form,fieldset{display:grid;gap:.8rem;max-width:760px}form,fieldset,.activity{border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);padding:1rem}h2,h3,p{margin:0}p,label,small{color:var(--tk-muted);line-height:1.5}label{display:grid;gap:.4rem}.toggle{display:flex;align-items:center;gap:.5rem}.toggle input{width:auto}input,select,button{font:inherit;color:var(--tk-text);background:var(--tk-surface);border:1px solid var(--tk-border);border-radius:var(--tk-radius-md);padding:.65rem}button{width:max-content;cursor:pointer}button:disabled,fieldset:disabled{opacity:.6}a{color:var(--tk-text)}.actions{display:flex;gap:.6rem;flex-wrap:wrap}.hint{font-size:.9rem}.activity{gap:.35rem}</style>
