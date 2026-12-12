// All dynamic copy is plain text. Only the renderer owns markup and link attributes.
const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const lines = value => escape(value).replace(/\r?\n/g,'<br>');
const table = 'role="presentation" border="0" cellspacing="0" cellpadding="0"';
const label = 'font:700 11px/17px Arial,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#80e4f6';
const body = 'font:16px/25px Arial,sans-serif;color:#d6d9e7;overflow-wrap:anywhere;word-break:break-word';
const small = 'font:13px/20px Arial,sans-serif;color:#adb4cb';
const support = 'support@proplogai.com';

function href(url) {
  if (url === '{{ .ConfirmationURL }}' || url === '{{{RESEND_UNSUBSCRIBE_URL}}}') return url;
  if (!/^https:\/\/[a-z0-9.-]+\//i.test(url)) throw new Error('Invalid mail link');
  return escape(url);
}

function panel(content) {
  return `<table ${table} width="100%" style="table-layout:fixed"><tr><td bgcolor="#202339" style="border-left:3px solid #a78bfa;border-radius:6px;padding:16px 18px;${body}">${content}</td></tr></table>`;
}

function block(item) {
  if (typeof item === 'string') return [lines(item),item];
  if (item.code) return [panel(`<div style="font:bold 30px/38px 'Courier New',monospace;text-align:center;letter-spacing:4px;color:#fff">${escape(item.code)}</div>`),item.code];
  if (item.rows) {
    const rows = item.rows.filter(([,v])=>v != null && v !== '');
    return [panel(`<table ${table} width="100%" style="table-layout:fixed">${rows.map(([k,v])=>
      `<tr><td width="39%" valign="top" style="padding:5px 4px 5px 0;${small}">${escape(k)}</td><td align="right" style="padding:5px 0;${body};font-size:15px;font-weight:bold;color:#fff">${escape(v)}</td></tr>`).join('')}</table>`),
      rows.map(([k,v])=>k+'  '+v).join('\n')];
  }
  return [panel(`<div style="${label};margin-bottom:6px">${escape(item.title)}</div>${lines(item.copy)}`),
    [item.title,item.copy].join('\n')];
}

export function mail({subject, category, title, preview, blocks, action, note, optout, footer}) {
  const parts = blocks.map(block);
  const text = [title,...parts.map(([,plain])=>plain),action && action[0]+'  '+action[1],note,
    footer,optout && optout[0]+'  '+optout[1],'PropLogAI support  '+support].filter(Boolean).join('\n\n');
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background-color:#090a12">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">${escape(preview || title)}</div>
<table ${table} width="100%" bgcolor="#090a12"><tr><td align="center" style="padding:28px 10px">
<!--[if mso]><table role="presentation" width="580"><tr><td><![endif]-->
<table ${table} width="100%" bgcolor="#141625" style="max-width:580px;table-layout:fixed;border:1px solid #2d3045;border-radius:16px">
<tr><td style="padding:24px 24px 20px;border-bottom:1px solid #30334b">
<table ${table}><tr><td width="47"><img src="https://proplogai.com/api/logo" width="36" height="36" alt="" style="display:block;border:0"></td>
<td style="font:bold 22px/28px Arial,sans-serif;color:#ffffff;letter-spacing:-0.8px">PropLog<span style="color:#a78bfa">AI</span></td></tr></table></td></tr>
<tr><td style="padding:26px 24px 4px;${label}">${escape(category)}</td></tr>
<tr><td style="padding:0 24px 4px"><h1 style="font:700 27px/34px Arial,sans-serif;letter-spacing:-0.7px;color:#fff;margin:0;overflow-wrap:anywhere">${escape(title)}</h1></td></tr>
${parts.map(([rich])=>`<tr><td style="padding:16px 24px 0;${body}">${rich}</td></tr>`).join('')}
${action ? `<tr><td style="padding:24px 24px 0"><table ${table}><tr><td align="center" bgcolor="#a78bfa" style="border-radius:8px;mso-padding-alt:14px 20px"><a href="${href(action[1])}" style="display:inline-block;padding:14px 20px;color:#08080f;text-decoration:none;font:bold 15px/20px Arial,sans-serif">${escape(action[0])}</a></td></tr></table></td></tr>` : ''}
${note ? `<tr><td style="padding:18px 24px 0;${small}">${lines(note)}</td></tr>` : ''}
<tr><td height="26" style="line-height:0;font-size:0">&nbsp;</td></tr>
<tr><td style="border-top:1px solid #30334b;padding:18px 24px;${small};overflow-wrap:anywhere">
${footer ? lines(footer)+'<br>' : ''}${optout ? `<a href="${href(optout[1])}" style="color:#c4b5fd;text-decoration:underline">${escape(optout[0])}</a><br>` : ''}
Need help? <a style="color:#80e4f6;text-decoration:underline" href="mailto:${support}">${support}</a></td></tr>
</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
  return {subject,html,text};
}
