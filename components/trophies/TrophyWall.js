'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createTrophy, deleteTrophy, togglePublic } from '@/app/dashboard/trophies/actions';
import { categoryLabel, milestoneDate, trophyCategories } from '@/lib/trophy-display';
import WorkspaceParticles from '@/components/dashboard/WorkspaceParticles';
import { useToast } from '@/components/ui/Toast';
import { TrophyEmptyIcon } from '@/components/ui/EmptyStates';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { UpgradeModal } from '@/components/ui/BlurGate';
import { CertificateImage, CertificateActions } from './Certificate';
import UploadTrophyForm from './UploadTrophyForm';
import './trophies.css';

function Dialog({ title, onClose, busy = false, wide = false, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const trigger = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  function keepTabInDialog(event) {
    if (event.key !== 'Tab') return;
    const controls = ref.current.querySelectorAll('a[href],button:enabled,input:enabled,select:enabled,textarea:enabled');
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  return <dialog onKeyDown={keepTabInDialog} className={'tw-dialog' + (wide ? ' tw-viewer' : '')} ref={ref} aria-labelledby="tw-dialog-title"
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    onClick={event => { if (!busy && event.target === ref.current) onClose(); }}>
    <div className="tw-dialog-body">
      <header><h2 id="tw-dialog-title">{title}</h2>
        <button type="button" className="tw-close" disabled={busy} onClick={onClose} aria-label="Close dialog">×</button>
      </header>
      {children}
    </div>
  </dialog>;
}

function TrophyCard({ trophy, featured, fresh, onView, onToggle, onCopy, onDelete, busy }) {
  const date = milestoneDate(trophy);
  return <article className={'tw-card' + (featured ? ' tw-featured' : '') + (fresh ? ' tw-fresh' : '')} aria-label={trophy.title}>
    <button type="button" className="tw-open" aria-label={'View certificate: ' + trophy.title} onClick={onView}>
      <CertificateImage trophy={trophy} eager={featured} />
    </button>
    <div className="tw-caption">
      <p className="tw-kind">{categoryLabel(trophy.category)}</p>
      <h2>{trophy.title}</h2>
      <p className="tw-meta">{[trophy.firm_name, date].filter(Boolean).join(' · ')}</p>
      {trophy.description && <p className="tw-description">{trophy.description}</p>}
      <div className="tw-card-actions">
        <button type="button" className="tw-text" disabled={busy} onClick={onToggle}>{trophy.is_public ? 'Turn link off' : 'Enable share link'}</button>
        {trophy.is_public && trophy.share_id && <button type="button" className="tw-text" onClick={onCopy}>Copy link</button>}
        <button type="button" className="tw-delete" disabled={busy} onClick={onDelete}>Delete</button>
      </div>
    </div>
  </article>;
}

export default function TrophyWall({ trophies, firmNames, limit, initialAdd }) {
  const atLimit = limit !== null && trophies.length >= limit;
  const router = useRouter();
  const toast = useToast();
  const [upload, setUpload] = useState(initialAdd && !atLimit);
  const [upgrade, setUpgrade] = useState(initialAdd && atLimit);
  const [saving, setSaving] = useState(false);
  const [viewId, setViewId] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [savedId, setSavedId] = useState(null);
  const [firm, setFirm] = useState('');
  const [category, setCategory] = useState('');
  const firms = [...new Set(trophies.map(t => t.firm_name).filter(Boolean))].sort();
  const filtered = trophies.filter(t => (!firm || t.firm_name === firm) && (!category || t.category === category));
  const viewed = trophies.find(t => t.id === viewId);
  const justSaved = Boolean(savedId && trophies.some(t => t.id === savedId));
  useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setSavedId(null), 1100);
    return () => clearTimeout(timer);
  }, [justSaved, savedId]);

  useEffect(() => {
    if (!initialAdd) return;
    if (atLimit) { setUpgrade(true); return; }
    setUpload(true);
    router.replace('/dashboard/trophies', { scroll: false });
  }, [initialAdd, atLimit, router]);

  function clearFilters() { setFirm(''); setCategory(''); }
  function add() { if (atLimit) setUpgrade(true); else setUpload(true); }
  async function save(data) {
    const result = await createTrophy(data);
    if (result.ok) {
      clearFilters();
      setSavedId(result.id);
      setUpload(false);
      toast?.success('Certificate saved');
      router.refresh();
    }
    return result;
  }

  async function changeLink(trophy) {
    setBusy(true);
    try {
      const result = await togglePublic(trophy.id, !trophy.is_public);
      if (result.error) { toast?.error(result.error); return; }
      toast?.success(result.share_id ? 'Share link enabled' : 'Share link turned off');
      router.refresh();
    } catch { toast?.error('Could not update the share link. Try again.'); }
    finally { setBusy(false); }
  }

  async function copy(trophy) {
    try {
      await navigator.clipboard.writeText(window.location.origin + '/trophy/' + trophy.share_id);
      toast?.success('Link copied');
    } catch {
      setViewId(trophy.id);
      toast?.warning('Open the shared page to copy its address.');
    }
  }

  async function remove() {
    if (!deleting || busy) return;
    setBusy(true);
    try {
      const result = await deleteTrophy(deleting.id);
      if (result.error) { toast?.error(result.error); return; }
      if (firm && !trophies.some(t => t.id !== deleting.id && t.firm_name === firm)) setFirm('');
      setDeleting(null);
      toast?.success('Certificate deleted');
      router.refresh();
    } catch { toast?.error('Could not delete the certificate. Try again.'); }
    finally { setBusy(false); }
  }

  return <div className="ws-page tw-page">
    <header className="ws-hero tw-hero">
      <WorkspaceParticles />
      <div>
        <p className="ws-account"><i aria-hidden="true" />All accounts</p>
        <h1>Trophy <span>Wall</span></h1>
        <p className="tw-total">{trophies.length} {trophies.length === 1 ? 'milestone' : 'milestones'}
          {firms.length > 0 && ' across ' + firms.length + (firms.length === 1 ? ' firm' : ' firms')}
          {limit !== null && <span>Basic · {trophies.length}/{limit} spaces used</span>}
        </p>
      </div>
      {trophies.length > 0 && <button type="button" className="ws-primary" onClick={add}>{atLimit ? 'Upgrade for more space' : 'Add certificate'} <span aria-hidden="true">{atLimit ? '↗' : '+'}</span></button>}
    </header>

    {trophies.length === 0 ? <section className="tw-empty">
      <TrophyEmptyIcon />
      <h2>Your first milestone goes here.</h2>
      <p>Save a challenge pass, funded account certificate or payout receipt. You choose when to enable a share link.</p>
      <button type="button" className="ws-primary" onClick={add}>Add your first certificate <span aria-hidden="true">+</span></button>
    </section> : <>
      <div className="tw-toolbar">
        <h2>Your collection</h2>
        {trophies.length > 1 && <div className="tw-filters">
          <label><span className="sr-only">Filter by firm</span><select value={firm} onChange={e => setFirm(e.target.value)}>
            <option value="">All firms</option>{firms.map(name => <option key={name}>{name}</option>)}
          </select></label>
          <label><span className="sr-only">Filter by type</span><select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All types</option>{trophyCategories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select></label>
        </div>}
      </div>
      {(firm || category) && <div className="tw-filter-result">
        <p role="status">{filtered.length} of {trophies.length} milestones</p>
        <button type="button" className="tw-text" onClick={clearFilters}>Clear filters</button>
      </div>}
      <div className="tw-gallery">{filtered.map((trophy, index) => <TrophyCard key={trophy.id}
        trophy={trophy} featured={index === 0} fresh={savedId === trophy.id} busy={busy}
        onView={() => setViewId(trophy.id)} onToggle={() => changeLink(trophy)}
        onCopy={() => copy(trophy)} onDelete={() => setDeleting(trophy)} />)}</div>
      {filtered.length === 0 && <p className="tw-no-results">No certificates match these filters.</p>}
    </>}

    {viewed && <Dialog wide title={viewed.title} onClose={() => setViewId(null)}>
      <p className="tw-meta">{[categoryLabel(viewed.category), viewed.firm_name, milestoneDate(viewed)].filter(Boolean).join(' · ')}</p>
      <CertificateImage trophy={viewed} eager />
      {viewed.description && <p className="tw-description">{viewed.description}</p>}
      <CertificateActions trophy={viewed} />
      {viewed.is_public && viewed.share_id && <a className="tw-shared" href={'/trophy/' + viewed.share_id} target="_blank" rel="noopener noreferrer">View shared page ↗</a>}
    </Dialog>}
    {upload && <Dialog title="Add certificate" busy={saving} onClose={() => setUpload(false)}>
      <UploadTrophyForm onSave={save} onCancel={() => setUpload(false)} onBusyChange={setSaving}
        firmNames={[...new Set([...firmNames, ...firms])].sort()} />
    </Dialog>}
    <ConfirmDialog open={!!deleting} onClose={() => { if (!busy) setDeleting(null); }} onConfirm={remove}
      title="Delete this certificate?" message={deleting ? '“' + deleting.title + '” will be removed from your wall and its share link will stop working.' : ''}
      loading={busy} />
    {upgrade && <UpgradeModal onClose={() => setUpgrade(false)} feature="trophy_uploads" />}
  </div>;
}
