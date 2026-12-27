<script setup>
import { ref, computed, onMounted } from 'vue'
import { store, touchMeta, signOut, importBackup, sync, sealAll, purge } from '~/composables/useStore'
import { ui, openSheet, ask, toast, unlock, createPin, ensureKey, askText, newPassphrase } from '~/composables/useUi'
import { vault, changePassphrase, removeVault } from '~/composables/useVault'
import { useNoteActions } from '~/composables/useActions'

const { backup } = useNoteActions()
const s = computed(() => store.meta.settings)
const set = (k, v) => { store.meta.settings[k] = v; touchMeta() }
const fail = e => toast(e?.data?.statusMessage || 'That did not work. Check your connection.')
const choose = (title, key, options) => openSheet({ title, items: options.map(o => ({ label: o, checked: s.value[key] === o, run: () => set(key, o) })) })

async function appLock(on) {
  if (on) { if (!s.value.pin && !await createPin()) return; ui.unlockedApp = true; set('lockApp', true) }
  else if (await unlock()) set('lockApp', false)
}
async function changePin() {
  if (s.value.pin && !await unlock('Current PIN')) return
  if (await createPin()) toast('PIN saved')
}
const file = ref()

/* encryption of locked notes */
const encText = computed(() => !vault.record ? 'Set a passphrase' : vault.open ? 'On. Tap to change passphrase' : 'Tap to enter your passphrase')
async function encryption() {
  if (!vault.record || !vault.open) { if (await ensureKey()) toast('Locked notes are encrypted'); return }
  const current = await askText('Current passphrase', 'Continue')
  if (!current) return
  const next = await newPassphrase()
  if (!next) return
  try { toast(await changePassphrase(current, next) ? 'Passphrase changed' : 'Wrong passphrase') } catch { toast('Connect to the internet and try again') }
}
async function resetEncryption() {
  const lost = () => Object.values(store.notes).filter(n => n.locked && n.enc && !n.purged)
  if (!await ask('Reset encryption?', `${lost().length} encrypted notes will be deleted for good.`, 'Reset')) return
  const password = await askText('Account password', 'Reset encryption')
  if (!password) return
  try {
    const gone = lost()
    await removeVault(password)
    gone.forEach(purge)
    toast('Encryption reset')
  } catch (e) { fail(e) }
}
const exporting = ref(''), importing = ref(false)
async function runExport() {
  if (exporting.value === 'busy') return
  exporting.value = 'busy'
  try { exporting.value = await backup() ? 'done' : '' } catch { exporting.value = ''; toast('Could not export') }
  if (exporting.value === 'done') setTimeout(() => exporting.value = '', 2500)
}
async function importFile(e) {
  const f = e.target.files[0]
  e.target.value = ''
  if (!f) return
  if (!await ask('Import backup?', 'Notes in the file are added. Newer copies on this account are kept.', 'Import', 'ImportSquare')) return
  importing.value = true
  try { toast(`${await importBackup(JSON.parse(await f.text()))} notes imported`) } catch { toast('That file is not a Margin backup') }
  importing.value = false
}
function newPhrase() {
  openSheet({ title: 'Confirm password', type: 'password', action: 'Create recovery phrase', submit: async password => {
    try {
      const { phrase } = await $fetch('/api/auth/phrase', { method: 'POST', body: { password } })
      store.user.hasPhrase = true
      openSheet({ title: 'Write this down', text: phrase, copy: true })
    } catch (e) { fail(e) }
  } })
}
function newPassword() {
  const save = current => openSheet({ title: 'New password', type: 'password', action: 'Save password', submit: async next => {
    try { await $fetch('/api/auth/password', { method: 'POST', body: { current, next } }); store.user.recovered = false; toast('Password changed') } catch (e) { fail(e) }
  } })
  if (store.user.recovered) return save('')
  openSheet({ title: 'Current password', type: 'password', action: 'Continue', submit: save })
}
async function leave() {
  const unsaved = store.metaDirty || Object.values(store.notes).some(n => n.dirty)
  if (!await ask('Sign out?', unsaved ? 'Some changes have not synced yet and will be lost.' : 'Notes are removed from this device and stay in your account.', 'Sign out', 'Logout')) return
  try { await signOut(); await navigateTo('/login', { replace: true }) } catch (e) { fail(e) }
}
function remove() {
  openSheet({ title: 'Password to delete account', type: 'password', action: 'Continue', submit: async password => {
    if (!await ask('Delete account?', 'Your account and every note are erased for good.', 'Delete')) return
    try { await $fetch('/api/auth/delete', { method: 'POST', body: { password } }); await signOut(false); await navigateTo('/login', { replace: true }) } catch (e) { fail(e) }
  } })
}
/* AI apps (MCP) */
const connections = ref([])
const loadConnections = () => $fetch('/api/connections').then(r => connections.value = r.connections).catch(() => {})
onMounted(loadConnections)
const showAddress = () => openSheet({ title: 'MCP server address', text: location.origin + '/mcp', copy: true, url: true })
async function disconnect(c) {
  if (!await ask('Disconnect app?', `${c.name} will lose access to your notes.`, 'Disconnect', 'Logout')) return
  try { await $fetch(`/api/connections/${c.id}`, { method: 'DELETE' }); await loadConnections() } catch (e) { fail(e) }
}
const installer = ref(null)
const standalone = ref(false)
onMounted(() => { standalone.value = matchMedia('(display-mode: standalone)').matches; installer.value = window.__install || null })
async function install() {
  const p = window.__install
  if (standalone.value) return toast('Already installed')
  if (!p) return openSheet({ title: 'Install Margin', text: 'Android or desktop Chrome: open the browser menu and choose “Install app”. iPhone: tap Share, then “Add to Home Screen”.' })
  p.prompt(); await p.userChoice; window.__install = null
}
const syncText = computed(() => ({ syncing: 'Syncing now', synced: 'Everything is synced', offline: 'Offline. Changes are saved here.', error: 'Sync failed. Tap to retry.', expired: 'Signed out. Sign in again.' })[store.sync] || 'Tap to sync')
const resync = () => store.sync === 'expired' ? navigateTo('/login') : sync()
</script>

<template>
  <h1>Make it<br>yours.</h1>

  <div class="group"><span class="label">Account</span><div class="panel">
    <div class="item"><span class="tile t"><Icon name="Profile" /></span><span class="txt"><b>{{ store.user.name }}</b><small>{{ store.user.email }}</small></span></div>
    <button class="item" @click="resync"><span class="tile t"><Icon name="Refresh2" /></span><span class="txt"><b>Sync</b><small>{{ syncText }}</small></span></button>
    <button class="item" @click="newPassword"><span class="tile t"><Icon name="Key" /></span><span class="txt"><b>Change password</b></span></button>
    <button class="item" @click="newPhrase"><span class="tile t"><Icon name="DocumentText" /></span><span class="txt"><b>Recovery phrase</b><small>{{ store.user.hasPhrase ? 'Set. Create a new one' : 'Sign in without your password' }}</small></span></button>
  </div></div>

  <div class="group"><span class="label">AI apps</span><div class="panel">
    <button class="item" @click="showAddress"><span class="tile t"><Icon name="Link2" /></span><span class="txt"><b>Connect an AI app</b><small>Copy your MCP server address</small></span></button>
    <button v-for="c in connections" :key="c.id" class="item" @click="disconnect(c)"><span class="tile"><Icon name="Unlock" /></span><span class="txt"><b>{{ c.name }}</b><small>{{ c.scope.includes('write') ? 'Read and edit' : 'Read only' }} · Tap to disconnect</small></span></button>
  </div></div>

  <div class="group"><span class="label">Privacy</span><div class="panel">
    <Switch label="Lock the app" hint="Ask for PIN on opening" icon="Lock1" :model-value="s.lockApp" @toggle="appLock" />
    <button class="item" @click="changePin"><span class="tile"><Icon name="Key" /></span><span class="txt"><b>{{ s.pin ? 'Change PIN' : 'Set a PIN' }}</b><small>One PIN for the app and locked notes</small></span></button>
    <button class="item" @click="encryption"><span class="tile t"><Icon name="Lock1" /></span><span class="txt"><b>Encryption</b><small>{{ encText }}</small></span></button>
    <button v-if="vault.record" class="item" @click="resetEncryption"><span class="tile"><Icon name="Refresh2" /></span><span class="txt"><b>Reset encryption</b><small>If you forgot the passphrase</small></span></button>
  </div></div>

  <div class="group"><span class="label">Appearance</span><div class="panel">
    <Switch label="Night paper" hint="Darker surfaces" icon="Moon" :model-value="s.dark" @toggle="v => set('dark', v)" />
    <Switch label="Folder grid" hint="Big folder tiles" icon="Folder2" :model-value="s.folderGrid" @toggle="v => set('folderGrid', v)" />
    <Switch label="Grid view" hint="Cards side by side" icon="Grid2" :model-value="s.grid" @toggle="v => set('grid', v)" />
    <Switch label="Note previews" hint="Show text on cards" icon="DocumentText" :model-value="s.previews" @toggle="v => set('previews', v)" />
    <Switch label="Calm motion" hint="Turn animations off" icon="Flash" :model-value="s.still" @toggle="v => set('still', v)" />
    <Switch label="Ask before deleting" hint="Confirm before trashing" icon="InfoCircle" :model-value="s.confirm" @toggle="v => set('confirm', v)" />
    <button class="item" @click="choose('Reading size', 'size', ['Small', 'Medium', 'Large'])"><span class="tile t"><Icon name="Smallcaps" /></span><span class="txt"><b>Reading size</b><small>{{ s.size }}</small></span><Icon name="ArrowDown2" /></button>
    <button class="item" @click="choose('Sort order', 'sort', ['Manual', 'Newest', 'Oldest', 'Title'])"><span class="tile t"><Icon name="Sort" /></span><span class="txt"><b>Sort order</b><small>{{ s.sort }}</small></span><Icon name="ArrowDown2" /></button>
  </div></div>

  <div class="group"><span class="label">Your data</span><div class="panel">
    <NuxtLink class="item" to="/trash"><span class="tile t"><Icon name="Trash" /></span><span class="txt"><b>Trash</b><small>Restore or delete for good</small></span></NuxtLink>
    <button class="item" aria-live="polite" @click="runExport"><span class="tile t"><Icon name="ExportSquare" /></span><span class="txt"><b>Export backup</b><small>{{ exporting === 'busy' ? 'Preparing…' : exporting === 'done' ? 'Downloaded' : 'Readable JSON with images' }}</small></span></button>
    <button class="item" @click="file.click()"><span class="tile t"><Icon name="ImportSquare" /></span><span class="txt"><b>Import backup</b><small>{{ importing ? 'Importing…' : 'Add notes from a file' }}</small></span></button>
    <button class="item" @click="install"><span class="tile t"><Icon name="DocumentDownload" /></span><span class="txt"><b>Install app</b><small>{{ standalone ? 'Installed' : 'Add to this device' }}</small></span></button>
  </div></div>
  <input ref="file" type="file" accept=".json,application/json" hidden @change="importFile">
  <button class="wide" @click="leave"><Icon name="Logout" />Sign out</button>
  <button class="link danger" @click="remove">Delete account</button>
</template>
