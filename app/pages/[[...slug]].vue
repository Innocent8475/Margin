<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { store, live, trashed, purge, touch, touchMeta } from '~/composables/useStore'
import { ui, openSheet, ask, toast } from '~/composables/useUi'
import { useNoteActions } from '~/composables/useActions'

// One component for every route, so lists stay mounted and keep their scroll.
definePageMeta({ key: 'shell', validate: r => /^\/($|pinned$|folders$|settings$|trash$|note\/[\w-]+$)/.test(r.path) })
const route = useRoute(), router = useRouter()
const { create, trashOptions } = useNoteActions()

const noteId = computed(() => route.path.startsWith('/note/') ? route.path.slice(6) : null)
const section = ref('notes')
watch(() => route.path, p => { if (!p.startsWith('/note/')) section.value = p.slice(1) || 'notes' }, { immediate: true })
const isList = computed(() => section.value === 'notes' || section.value === 'pinned')

const scroller = ref(), positions = {}
const remember = () => positions[section.value] = scroller.value.scrollTop
watch(section, async s => { await nextTick(); scroller.value.scrollTop = positions[s] || 0 })

const filter = ref('All'), query = ref(''), searchEl = ref()
const settings = computed(() => store.meta.settings)
const shown = computed(() => {
  const q = query.value.trim().toLowerCase(), sort = settings.value.sort
  return live()
    .filter(n => (section.value !== 'pinned' || n.pin) && (filter.value === 'All' || n.folder === filter.value) &&
      (!q || (n.title + ' ' + (n.locked ? '' : n.body)).toLowerCase().includes(q)))
    .sort((a, b) => (b.pin - a.pin) || (sort === 'Title' ? a.title.localeCompare(b.title) : sort === 'Newest' ? b.updatedAt - a.updatedAt : sort === 'Oldest' ? a.updatedAt - b.updatedAt : b.order - a.order))
})
watch(() => store.meta.folders, f => { if (filter.value !== 'All' && !f.includes(filter.value)) filter.value = 'All' })
const count = n => n + (n === 1 ? ' note' : ' notes')
const toggleGrid = () => { settings.value.grid = !settings.value.grid; touchMeta() }

const toggleFolders = () => { settings.value.folderGrid = !settings.value.folderGrid; touchMeta() }
const countIn = f => count(live().filter(n => n.folder === f).length)

const newNote = () => {
  const extra = { folder: filter.value === 'All' ? store.meta.folders[0] : filter.value, pin: section.value === 'pinned' }
  openSheet({ title: 'Create', items: [
    { label: 'Text note', hint: 'Markdown writing', icon: 'DocumentText', run: () => create('', extra) },
    { label: 'Checklist', hint: 'Items you can tick off', icon: 'TaskSquare', tone: true, run: () => create('- [ ] ', extra) }
  ] })
}
const sortSheet = () => openSheet({ title: 'Sort notes', items: ['Manual', 'Newest', 'Oldest', 'Title'].map(o => ({ label: o, checked: settings.value.sort === o, run: () => { settings.value.sort = o; touchMeta() } })) })

function folderForm(old) {
  openSheet({ title: old ? 'Rename folder' : 'New folder', value: old, max: 24, placeholder: 'Folder name', action: old ? 'Rename folder' : 'Create folder', submit: name => {
    if (name !== old && [...store.meta.folders, 'All'].some(f => f.toLowerCase() === name.toLowerCase())) return toast('That name is taken')
    if (old) {
      store.meta.folders[store.meta.folders.indexOf(old)] = name
      Object.values(store.notes).filter(n => n.folder === old && !n.purged).forEach(n => touch(n, { folder: name }))
      if (filter.value === old) filter.value = name
    } else store.meta.folders.push(name)
    touchMeta()
  } })
}
async function removeFolder(name) {
  if (store.meta.folders.length === 1) return toast('Keep at least one folder')
  const to = store.meta.folders.find(f => f !== name)
  if (!await ask('Delete folder?', `Notes in “${name}” will move to “${to}”.`, 'Delete')) return
  store.meta.folders = store.meta.folders.filter(f => f !== name)
  Object.values(store.notes).filter(n => n.folder === name && !n.purged).forEach(n => touch(n, { folder: to }))
  touchMeta()
}
const folderMenu = f => openSheet({ title: f, items: [{ label: 'Rename', icon: 'Edit2', run: () => folderForm(f) }, { label: 'Delete folder', icon: 'Trash', tone: true, run: () => removeFolder(f) }] })
const openFolder = f => { filter.value = f; router.push('/') }
async function emptyTrash() {
  const gone = trashed()
  if (await ask('Empty trash?', `${count(gone.length)} will be gone for good.`, 'Empty')) gone.forEach(purge)
}

function keys(e) {
  if (e.target.closest('input, textarea, dialog') || e.ctrlKey || e.metaKey || e.altKey || ui.pin) return
  if (e.key === 'n') { e.preventDefault(); newNote() }
  if (e.key === '/') { e.preventDefault(); searchEl.value?.focus() }
}
onMounted(() => addEventListener('keydown', keys))
onBeforeUnmount(() => removeEventListener('keydown', keys))

const NAV = [['/', 'notes', 'Note1', 'Notes'], ['/pinned', 'pinned', 'Star1', 'Pinned'], ['/folders', 'folders', 'Folder2', 'Folders'], ['/settings', 'settings', 'Setting2', 'Settings']]
</script>

<template>
  <main class="shell" :class="[isList ? 'with-list' : 'wide-pane', { editing: noteId }]">
    <nav aria-label="Main">
      <Logo />
      <NuxtLink v-for="[to, key, icon, label] in NAV" :key="key" :to="to" class="tab" :aria-current="section === key ? 'page' : undefined"><Icon :name="icon" />{{ label }}</NuxtLink>
      <button class="wide teal side-new" @click="newNote"><Icon name="Add" />New note</button>
    </nav>

    <section class="listpane">
      <header>
        <button v-if="section === 'trash'" class="btn" aria-label="Back" @click="router.push('/settings')"><Icon name="ArrowLeft" /></button>
        <Logo v-else />
        <button v-if="isList" class="btn" aria-label="Sort notes" @click="sortSheet"><Icon name="Sort" /></button>
      </header>
      <div ref="scroller" class="scroll" @scroll.passive="remember">
        <div :key="section" class="content">
          <template v-if="isList">
            <h1>{{ section === 'pinned' ? 'Pinned' : 'Your' }}<br>notes.</h1>
            <label class="search"><Icon name="SearchNormal1" /><input ref="searchEl" v-model="query" type="search" placeholder="Search notes" aria-label="Search notes"></label>
            <div class="ftabs" role="group" aria-label="Folders">
              <button v-for="f in ['All', ...store.meta.folders]" :key="f" :aria-pressed="filter === f" @click="filter = f; $event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })">{{ f }}</button>
            </div>
            <div class="bar"><span class="label">{{ count(shown.length) }}</span><button class="btn" :aria-label="settings.grid ? 'Show as list' : 'Show as grid'" @click="toggleGrid"><Icon :name="settings.grid ? 'RowVertical' : 'Grid2'" /></button></div>
            <NoteList :notes="shown" :active="noteId" />
            <div v-if="!shown.length" class="empty"><span class="tile"><Icon name="Note1" /></span><p>No notes here yet.</p></div>
          </template>

          <template v-else-if="section === 'folders'">
            <h1>Your<br>folders.</h1>
            <div class="bar"><span class="label">{{ store.meta.folders.length }} {{ store.meta.folders.length === 1 ? 'folder' : 'folders' }}</span><button class="btn" :aria-label="settings.folderGrid ? 'Show folders as list' : 'Show folders as grid'" @click="toggleFolders"><Icon :name="settings.folderGrid ? 'RowVertical' : 'Grid2'" /></button></div>
            <div v-if="settings.folderGrid" class="folders">
              <div v-for="f in store.meta.folders" :key="f" class="folder">
                <button class="folder-open" @click="openFolder(f)"><Icon name="Folder2" /><b>{{ f }}</b><small>{{ countIn(f) }}</small></button>
                <button class="folder-more" :aria-label="'Options for ' + f" @click="folderMenu(f)"><Icon name="More" /></button>
              </div>
            </div>
            <div v-else class="panel">
              <div v-for="f in store.meta.folders" :key="f" class="item">
                <span class="tile t"><Icon name="Folder2" /></span>
                <button class="txt" @click="openFolder(f)"><b>{{ f }}</b><small>{{ countIn(f) }}</small></button>
                <button class="btn" :aria-label="'Options for ' + f" @click="folderMenu(f)"><Icon name="More" /></button>
              </div>
            </div>
            <button class="wide" @click="folderForm()"><Icon name="Add" />New folder</button>
          </template>

          <template v-else-if="section === 'trash'">
            <h1>Deleted<br>notes.</h1>
            <NoteList :notes="trashed()" trash />
            <div v-if="!trashed().length" class="empty"><span class="tile"><Icon name="Trash" /></span><p>Trash is empty.</p></div>
            <button v-else class="wide ember" @click="emptyTrash">Empty trash</button>
          </template>

          <Settings v-else />
        </div>
      </div>
      <button v-if="isList" class="btn teal fab" aria-label="New note" @click="newNote"><Icon name="Add" /></button>
    </section>

    <Transition name="slide">
      <Editor v-if="noteId" :id="noteId" :key="noteId" />
      <div v-else class="blank"><span class="tile"><Icon name="Edit2" /></span><p>Choose a note, or press <b>N</b> for a new one.</p></div>
    </Transition>
  </main>
</template>
