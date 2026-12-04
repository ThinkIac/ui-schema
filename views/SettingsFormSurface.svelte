<script>
  export let surface;
  export let state = {};
  export let actionUrl = '';

  let form = {}, busy = false, error = '', notice = '';
  $: form = { ...state };

  function updateField(name, value) {
    form = { ...form, [name]: value };
  }

  function optionGroups(options) {
    return [...new Set(options.filter(option => option.group).map(option => option.group))]
      .map(group => ({ group, options: options.filter(option => option.group === group) }));
  }

  async function save() {
    busy = true;
    error = '';
    notice = '';
    try {
      const response = await fetch(actionUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: surface.submitAction, values: form }),
      });
      const result = await response.json();
      if (!response.ok || result.status >= 400) throw new Error(result.mensagem || result.error || 'Não foi possível salvar.');
      form = result.state || form;
      notice = result.notice || 'Preferências atualizadas.';
    } catch (cause) {
      error = cause.message;
    } finally {
      busy = false;
    }
  }
</script>

<section class="surface" aria-busy={busy}>
  <header><h2>{surface.title}</h2><p class="muted">{surface.description}</p></header>
  {#if error}<p class="notice error" role="alert">{error}</p>{/if}
  {#if notice}<p class="notice" role="status">{notice}</p>{/if}
  <form on:submit|preventDefault={save}>
    {#each surface.forms.preferences.fields as field (field.name)}
      {#if !field.visibleWhen || form[field.visibleWhen.field] === field.visibleWhen.value}
        {@const disabled = busy || Boolean(field.enabledWhen && !form[field.enabledWhen])}
        <label class:toggle={field.component === 'toggle'}>
          <span>{field.label}</span>
          {#if field.component === 'toggle'}
            <input type="checkbox" {disabled} checked={form[field.name]} on:change={(event) => updateField(field.name, event.currentTarget.checked)} />
          {:else if field.component === 'select'}
            <select {disabled} value={form[field.name]} on:change={(event) => updateField(field.name, event.currentTarget.value)}>
              {#each (field.options || []).filter(option => !option.group) as option}
                <option value={option.value}>{option.label}</option>
              {/each}
              {#each optionGroups(field.options || []) as { group, options }}
                <optgroup label={group}>
                  {#each options as option}<option value={option.value}>{option.label}</option>{/each}
                </optgroup>
              {/each}
            </select>
          {:else if field.component === 'textarea'}
            <textarea {disabled} maxlength={field.maxLength} rows="4" value={form[field.name]} on:input={(event) => updateField(field.name, event.currentTarget.value)}></textarea>
          {:else if field.type === 'number'}
            <input type="number" min={field.min} step="1" {disabled} value={form[field.name]} on:input={(event) => updateField(field.name, event.currentTarget.value)} />
          {:else}
            <input {disabled} value={form[field.name]} on:input={(event) => updateField(field.name, event.currentTarget.value)} />
          {/if}
        </label>
      {/if}
    {/each}
    <footer><button class="primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar'}</button></footer>
  </form>
</section>

<style>
  .surface, form { display: grid; gap: 1rem; }
  .surface * { box-sizing: border-box; }
  h2, p { margin: 0; }
  h2 { font-size: 1.5rem; letter-spacing: -.03em; }
  .muted, label { color: var(--tk-muted); font-size: .85rem; }
  .muted { line-height: 1.45; }
  form { max-width: 680px; }
  label { display: grid; gap: .4rem; }
  input, select, textarea {
    width: 100%;
    min-height: 2.55rem;
    padding: .6rem .7rem;
    border: 1px solid var(--tk-border);
    border-radius: var(--tk-radius-md);
    background: var(--tk-surface);
    color: var(--tk-text);
    font: inherit;
  }
  input:focus, select:focus, textarea:focus {
    border-color: var(--tk-border-hi);
    outline: 2px solid var(--tk-border);
    outline-offset: 1px;
  }
  .toggle { display: flex; align-items: center; justify-content: space-between; }
  .toggle input { width: 1.15rem; min-height: 1.15rem; accent-color: var(--tk-accent); }
  footer { display: flex; justify-content: flex-end; }
  .primary {
    border: 1px solid var(--tk-accent);
    border-radius: var(--tk-radius-md);
    background: var(--tk-accent);
    color: var(--tk-on-accent);
    cursor: pointer;
    padding: .65rem .9rem;
    font: inherit;
    font-weight: 700;
  }
  .primary:disabled { cursor: wait; opacity: .55; }
  .notice { border-left: 2px solid var(--tk-border-hi); padding: .75rem; }
  .error { color: var(--tk-danger, var(--tk-text)); }
</style>
