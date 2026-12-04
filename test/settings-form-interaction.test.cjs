const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const Module = require('node:module')
// Canvas is optional in jsdom; this workspace has no native canvas binary.
const originalLoad = Module._load
Module._load = function (request, ...args) {
  if (request === 'canvas') return {}
  return originalLoad.call(this, request, ...args)
}
const { JSDOM } = require('jsdom')
Module._load = originalLoad
const { compile } = require('svelte/compiler')

test('settings form mantém alterações e envia os valores escolhidos', async () => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost' })
  Object.assign(global, { window: dom.window, document: dom.window.document, CustomEvent: dom.window.CustomEvent })
  const source = fs.readFileSync(path.join(__dirname, '../views/SettingsFormSurface.svelte'), 'utf8')
  const code = compile(source, { format: 'cjs', generate: 'dom' }).js.code
  const componentModule = new Module(path.join(__dirname, 'compiled.cjs'), module)
  componentModule.filename = path.join(__dirname, 'compiled.cjs')
  componentModule.paths = module.paths
  componentModule._compile(code, componentModule.filename)
  const Component = componentModule.exports.default
  const { tick } = require('svelte')
  let submitted
  global.fetch = async (_, request) => {
    submitted = JSON.parse(request.body)
    return { ok: true, json: async () => ({ state: submitted.values }) }
  }
  const fields = [
    { name: 'enabled', component: 'toggle', label: 'Ativar' },
    { name: 'every', type: 'number', label: 'Intervalo', enabledWhen: 'enabled' },
    { name: 'model', component: 'select', label: 'Modelo', enabledWhen: 'enabled', options: [{ value: '', label: 'Escolha' }, { value: 'model', label: 'Modelo', group: 'Provider' }] },
    { name: 'mode', component: 'select', label: 'Modo', enabledWhen: 'enabled', options: [{ value: 'default', label: 'Default' }, { value: 'custom', label: 'Custom' }] },
    { name: 'prompt', component: 'textarea', label: 'Instruções', visibleWhen: { field: 'mode', value: 'custom' } },
  ]
  const instance = new Component({ target: document.body, props: { surface: { title: 'Resumo', forms: { preferences: { fields } }, submitAction: 'save' }, state: { enabled: false, every: 3, model: '', mode: 'default', prompt: '' }, actionUrl: '/save' } })
  const change = async (element, value, event = 'change') => {
    if (element.type === 'checkbox') element.checked = value
    else element.value = value
    element.dispatchEvent(new dom.window.Event(event, { bubbles: true }))
    await tick()
  }
  await change(document.querySelector('input[type=checkbox]'), true)
  assert.equal(document.querySelector('input[type=checkbox]').checked, true)
  assert.equal(document.querySelector('input[type=number]').disabled, false)
  await change(document.querySelector('input[type=number]'), '5', 'input')
  await change(document.querySelectorAll('select')[0], 'model')
  await change(document.querySelectorAll('select')[1], 'custom')
  await change(document.querySelector('textarea'), 'Próximos passos', 'input')
  document.querySelector('form').dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }))
  await tick()
  assert.deepEqual(submitted.values, { enabled: true, every: '5', model: 'model', mode: 'custom', prompt: 'Próximos passos' })
  instance.$destroy()
  dom.window.close()
})
