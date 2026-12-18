export function csv(rows) {
  const field = value => {
    let text = String(value ?? '');
    if (/^[\s]*[=+@-]/.test(text)) text = "'"+text;
    return '"'+text.replaceAll('"','""')+'"';
  };
  const columns = ['email','created_at','welcome_at','launch_at'];
  return [columns.join(','),...rows.map(row=>columns.map(key=>field(row[key])).join(','))].join('\r\n')+'\r\n';
}
