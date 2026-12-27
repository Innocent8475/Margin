import { store, touch, purge, blank, exportBackup } from './useStore'
import { ui, openSheet, ask, toast, unlock, createPin } from './useUi'

export function download(name, content, type) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type })); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const slug = s => (s || 'note').replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'note'

export function useNoteActions() {
  const router = useRouter(), route = useRoute()
  const leaveIfOpen = n => { if (route.path === `/note/${n.id}`) router.replace('/') }
  const guard = async n => !n.locked || await unlock()

  async function open(n) {
    if (!await guard(n)) return
    ui.unlockedNote = n.id
    const to = `/note/${n.id}`
    if (route.path.startsWith('/note/')) router.replace(to); else router.push(to)
  }
  function create(body = '', extra = {}) {
    const n = blank({ body, ...extra })
    store.notes[n.id] = n
    ui.unlockedNote = n.id
    ui.fresh = n.id
    if (route.path.startsWith('/note/')) router.replace(`/note/${n.id}`); else router.push(`/note/${n.id}`)
  }
  async function trash(n) {
    if (store.meta.settings.confirm && !await ask('Move to trash?', 'You can restore it later from Trash.', 'Move')) return
    touch(n, { deletedAt: Date.now() })
    leaveIfOpen(n)
    toast('Moved to trash', () => touch(n, { deletedAt: null }))
  }
  function pageStyle(n) {
    openSheet({ title: 'Page style', page: n, set: patch => touch(n, { page: { ...n.page, ...patch } }) })
  }
  function folders(n) {
    openSheet({ title: 'Move to folder', items: store.meta.folders.map(f => ({ label: f, checked: n.folder === f, run: () => touch(n, { folder: f }) })) })
  }
  async function lock(n) {
    if (n.locked) { if (await unlock()) { touch(n, { locked: false }); toast('Note unlocked') } return }
    if (!store.meta.settings.pin && !await createPin()) return
    ui.unlockedNote = n.id
    touch(n, { locked: true }); toast('Note locked')
  }
  async function options(n) {
    if (ui.unlockedNote !== n.id && !await guard(n)) return
    openSheet({ title: n.title || 'Untitled', items: [
      { label: n.pin ? 'Unpin' : 'Pin to top', icon: 'Star1', run: () => touch(n, { pin: !n.pin }) },
      { label: 'Page colour and background', icon: 'Paintbucket', run: () => pageStyle(n) },
      { label: 'Move to folder', icon: 'Folder2', hint: n.folder, run: () => folders(n) },
      { label: n.locked ? 'Remove lock' : 'Lock with PIN', icon: n.locked ? 'Unlock' : 'Lock1', run: () => lock(n) },
      { label: 'Duplicate', icon: 'Copy', run: () => { const { id, createdAt, updatedAt, order, base, ...rest } = n; touch(blank({ ...rest, title: (n.title || 'Untitled') + ' copy', order: n.order - 1 })); toast('Copy created') } },
      { label: 'Download as Markdown', icon: 'DocumentDownload', run: () => { download(slug(n.title) + '.md', `# ${n.title || 'Untitled'}\n\n${n.body}\n`, 'text/markdown'); toast('Downloaded') } },
      { label: 'Move to trash', icon: 'Trash', tone: true, run: () => trash(n) }
    ] })
  }
  async function trashOptions(n) {
    if (!await guard(n)) return
    openSheet({ title: n.title || 'Untitled', items: [
      { label: 'Restore', icon: 'Refresh2', run: () => { touch(n, { deletedAt: null }); toast('Note restored') } },
      { label: 'Delete forever', icon: 'Trash', tone: true, run: async () => { if (await ask('Delete forever?', 'This note cannot be brought back.', 'Delete')) purge(n) } }
    ] })
  }
  async function backup() {
    if (Object.values(store.notes).some(n => n.locked && !n.purged) && !await unlock('PIN to export locked notes')) return false
    const data = await exportBackup()
    download(`margin-backup-${data.exportedAt.slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json')
    return true
  }
  return { open, create, options, trashOptions, pageStyle, folders, backup }
}
