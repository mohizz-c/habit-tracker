const { t } = require('../i18n');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Renders { subject, text, html } for 'verify' or 'reset' in the user's language. `link` must be an http(s) URL we built. */
function render(type, lang, { name, link }) {
  const subject = t(lang, `email.${type}.subject`), hello = t(lang, 'email.hello', { name }),
    body = t(lang, `email.${type}.body`), button = t(lang, `email.${type}.button`),
    expires = t(lang, `email.${type}.expires`), ignore = t(lang, 'email.ignore'), fallback = t(lang, 'email.linkFallback');
  const text = `${hello}\n\n${body}\n\n${button}: ${link}\n\n${expires}\n${ignore}\n`;
  const html = `<!doctype html><html><body style="margin:0;background:#f5f4fb;font-family:Segoe UI,Roboto,Helvetica,Arial,'Noto Sans Tamil',sans-serif;color:#1d1a38">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:16px;padding:28px">
<tr><td style="font-size:20px;font-weight:800">🌱 HabitFlow</td></tr>
<tr><td style="padding-top:18px;font-size:15px;line-height:1.6">${esc(hello)}<br><br>${esc(body)}</td></tr>
<tr><td style="padding:22px 0"><a href="${esc(link)}" style="background:#7561ee;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:12px;font-weight:700;display:inline-block">${esc(button)}</a></td></tr>
<tr><td style="font-size:13px;color:#6b6988;line-height:1.6">${esc(expires)}<br>${esc(ignore)}<br><br>${esc(fallback)}<br><span style="word-break:break-all">${esc(link)}</span></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}
module.exports = { render, esc };
