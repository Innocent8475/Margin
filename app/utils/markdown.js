import { Marked } from 'marked'
import DOMPurify from 'dompurify'

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const marked = new Marked({ gfm: true, breaks: true })
marked.use({
  renderer: {
    image({ href, text }) {
      if (href.startsWith('file:')) return `<img data-file="${esc(href.slice(5))}" alt="${esc(text)}">`
      return /^https:/i.test(href) ? `<img src="${esc(href)}" alt="${esc(text)}" loading="lazy">` : esc(text)
    },
    checkbox({ checked }) { return `<input type="checkbox" data-task${checked ? ' checked' : ''}> ` }
  }
})
DOMPurify.addHook('afterSanitizeAttributes', n => {
  if (n.tagName === 'A') { n.setAttribute('target', '_blank'); n.setAttribute('rel', 'noopener noreferrer') }
  if (n.tagName === 'INPUT' && n.getAttribute('type') !== 'checkbox') n.remove()
})
export const renderMarkdown = src => DOMPurify.sanitize(marked.parse(src || ''), { ADD_ATTR: ['target'], FORBID_TAGS: ['style', 'form'], FORBID_ATTR: ['style'] })

/** Toggle the nth task checkbox, skipping fenced code. */
export function toggleTask(src, index) {
  let fence = null, seen = -1
  return src.split('\n').map(line => {
    const f = line.match(/^\s*(```|~~~)/)
    if (f) { if (!fence) fence = f[1]; else if (f[1] === fence) fence = null; return line }
    if (fence) return line
    return line.replace(/^(\s*(?:>\s*)*(?:[-*+]|\d+[.)])\s+\[)([ xX])(\]\s)/, (m, a, mark, b) =>
      ++seen === index ? a + (mark === ' ' ? 'x' : ' ') + b : m)
  }).join('\n')
}
export const plain = src => (src || '')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/^\s*[-*+]\s+\[[xX]\]\s/gm, '✓ ')
  .replace(/^\s*[-*+]\s+(\[ \]\s)?/gm, '• ')
  .replace(/^\s*(#{1,6}|>)\s?/gm, '')
  .replace(/(\*\*|__|~~|`|\*)/g, '')
  .replace(/\n\s*\n+/g, '\n')
  .trim()
