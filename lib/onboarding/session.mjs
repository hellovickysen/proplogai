export const demoCookie = 'pl_workspace_demo';
const paths = ['','accounts','rulebook','playbook','trades/new','calendar','analytics','trophies','prop-expenses',''];

export function demoPath(path, step) {
  if (path === '/api/ai-analytics/local-data') return step === '7';
  const section = paths[Number(step)-1];
  return section !== undefined && step === String(Number(step)) &&
    path === (section ? '/dashboard/' + section : '/dashboard');
}

export function validDemo(cookie, id, owner) {
  return Boolean(owner && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)
    && cookie === id + '.' + owner);
}
