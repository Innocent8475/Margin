import { Marked } from 'marked'
import DOMPurify from 'dompurify'
import hljs from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import c from 'highlight.js/lib/languages/c'
import css from 'highlight.js/lib/languages/css'
import go from 'highlight.js/lib/languages/go'
import java from 'highlight.js/lib/languages/java'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import python from 'highlight.js/lib/languages/python'
import rust from 'highlight.js/lib/languages/rust'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'
for (const [name, lang] of Object.entries({ bash, c, css, go, java, javascript, json, python, rust, sql, typescript, xml, yaml })) hljs.registerLanguage(name, lang)
hljs.registerAliases(['jsonc'], { languageName: 'json' })
hljs.registerAliases(['vue'], { languageName: 'xml' })

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const marked = new Marked({ gfm: true, breaks: true })
marked.use({
  renderer: {
    code({ text, lang }) {
      const name = (lang || '').trim().split(/\s+/)[0].toLowerCase()
      const body = name && hljs.getLanguage(name) ? hljs.highlight(text, { language: name, ignoreIllegals: true }).value : esc(text)
      return `<figure class="code"><figcaption><span>${esc(name || 'text')}</span><button type="button" data-wrap aria-pressed="false">Wrap</button><button type="button" data-copy aria-live="polite">Copy</button></figcaption><pre><code>${body}</code></pre></figure>`
    },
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
// Tables keep their natural width and scroll sideways instead of squeezing.
const scrollTables = html => html
  .replace(/<table>/g, '<div class="table"><table>').replace(/<\/table>/g, '</table></div>')
  .replace(/<(td|th)(\s[^>]*)?>/g, '<$1$2><div class="cell">').replace(/<\/(td|th)>/g, '</div></$1>')
export const renderMarkdown = src => scrollTables(DOMPurify.sanitize(marked.parse(src || ''), { ADD_ATTR: ['target'], FORBID_TAGS: ['style', 'form'], FORBID_ATTR: ['style'] }))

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
  .replace(/^[ \t]*```.*$/gm, '')                       // code fence lines
  .replace(/^[ \t]*\|?[ \t:|-]*-{3}[ \t:|-]*(\n|$)/gm, '') // table divider rows
  .replace(/^[ \t]*\|(.*?)\|?[ \t]*$/gm, (_, row) => row.split('|').map(c => c.trim()).filter(Boolean).join(' · '))
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/^\s*[-*+]\s+\[[xX]\]\s/gm, '✓ ')
  .replace(/^\s*[-*+]\s+(\[ \]\s)?/gm, '• ')
  .replace(/^\s*(#{1,6}|>)\s?/gm, '')
  .replace(/(\*\*|__|~~|`|\*)/g, '')
  .replace(/\n\s*\n+/g, '\n')
  .trim()
