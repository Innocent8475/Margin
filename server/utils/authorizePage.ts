const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function authorizePage(o: { params?: Record<string, string>, client?: string, host?: string, write?: boolean, email?: string, error?: string }) {
  const hidden = Object.entries(o.params || {}).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('')
  const body = !o.params
    ? `<h1>Cannot<br>connect.</h1><p>${esc(o.error)}</p>`
    : `<h1>Connect to<br>your notes.</h1>
<p><b>${esc(o.client)}</b> is asking for access. You will be sent back to <b>${esc(o.host)}</b>. Continue only if you started this.</p>
<form method="post" onsubmit="if(event.submitter&&event.submitter.value==='allow')event.submitter.textContent='Signing in…'">${hidden}
<label>Email<input name="email" type="email" autocomplete="username" required value="${esc(o.email)}"></label>
<label>Password<input name="password" type="password" autocomplete="current-password"></label>
<details><summary>Use recovery phrase instead</summary><label>Recovery phrase<textarea name="phrase" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea></label></details>
<fieldset><legend>Access</legend>
${o.write ? '<label class="pick"><input type="radio" name="access" value="write" checked>Read and edit</label>' : ''}
<label class="pick"><input type="radio" name="access" value="read"${o.write ? '' : ' checked'}>Read only</label></fieldset>
<p class="err" role="alert">${esc(o.error)}</p>
<button name="action" value="allow">Allow</button><button name="action" value="deny" class="plain" formnovalidate>Cancel</button>
</form>`
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connect to Margin</title><style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#F6F1E7;color:#111B2D;font:400 16px/1.55 'Instrument Sans',system-ui,sans-serif;padding:28px 24px}
main{max-width:400px;margin:0 auto}
.brand{font-size:20px;font-weight:600;padding-bottom:8px;display:inline-block;border-bottom:3px solid #12756A}
h1{font-size:38px;line-height:1.05;letter-spacing:-.03em;font-weight:600;margin:26px 0 14px}b{font-weight:600}
form{display:grid;gap:14px;margin-top:20px}label{display:block;font-size:14px;font-weight:600}
input:not([type=radio],[type=hidden]),textarea{display:block;width:100%;margin-top:6px;padding:12px 14px;font:inherit;background:#FEFDF9;border:1.5px solid #111B2D;border-radius:5px}
summary{cursor:pointer;text-decoration:underline;text-underline-offset:6px;margin-bottom:10px}
fieldset{border:0;display:grid;gap:8px}legend{font-size:14px;font-weight:600;margin-bottom:8px}
.pick{display:flex;align-items:center;gap:10px;font-weight:500}.pick input{width:18px;height:18px;accent-color:#12756A}
.err{color:#A8431F;font-weight:600;min-height:22px}
button{min-height:48px;font:inherit;font-weight:600;background:#12756A;color:#FEFDF9;border:1.5px solid #111B2D;border-radius:5px;cursor:pointer}
button.plain{background:#FEFDF9;color:#111B2D}:focus-visible{outline:2px solid #12756A;outline-offset:2px}
</style></head><body><main><span class="brand">Margin</span>${body}</main></body></html>`
}
