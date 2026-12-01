'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { processImageFile } from '@/lib/imageUtils';
import { trophyCategories } from '@/lib/trophy-display';
import './trophies.css';

function localToday() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function UploadTrophyForm({ onSave, onCancel, onBusyChange, firmNames = [], initialFirmName = '' }) {
  const formId = useId();
  const [asset, setAsset] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [firm, setFirm] = useState(initialFirmName);
  const [category, setCategory] = useState('payout');
  const activeSelection = useRef(0);
  const submitting = useRef(false);
  useEffect(() => () => { activeSelection.current += 1; }, []);
  useEffect(() => () => { if (asset) URL.revokeObjectURL(asset.preview); }, [asset]);

  async function selectFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const sequence = ++activeSelection.current;
    setAsset(null);
    setError('');
    if (file.size > 15 * 1024 * 1024) {
      setProcessing(false);
      setError('Choose a file under 15 MB.');
      return;
    }
    setProcessing(true);
    const result = await processImageFile(file);
    if (activeSelection.current !== sequence) {
      if (result.preview) URL.revokeObjectURL(result.preview);
      return;
    }
    setProcessing(false);
    if (result.error) { setError(result.error); return; }
    setAsset({ file: result.file, preview: result.preview, id: crypto.randomUUID() });
  }

  async function submit(event) {
    event.preventDefault();
    if (!asset || submitting.current) return;
    const fields = new FormData(event.currentTarget);
    if (!firm.trim() || !String(fields.get('title')).trim()) {
      setError('Enter a prop firm and a title for this certificate.');
      return;
    }
    submitting.current = true;
    setSaving(true);
    onBusyChange?.(true);
    setError('');
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { setError('Sign in again to save your certificate.'); return; }
      const bucket = supabase.storage.from('trophies');
      const path = user.id + '/' + asset.id + '.webp';
      const upload = await bucket.upload(path, asset.file, { upsert: true });
      if (upload.error) { setError('Upload failed. Try again with the selected file.'); return; }
      const { data: { publicUrl } } = bucket.getPublicUrl(path);
      const result = await onSave({
        draft_id: asset.id, firm_name: firm.trim(), title: String(fields.get('title')).trim(),
        category, description: fields.get('description'), file_url: publicUrl, trophy_date: fields.get('date') || null,
      });
      if (result?.error) {
        setError(result.error);
        // The row was declined. Remove only this draft's own uploaded object.
        if (!result.keepFile) await bucket.remove([path]);
      }
    } catch {
      setError('The save could not be confirmed. Retry with the same file.');
    } finally {
      submitting.current = false;
      setSaving(false);
      onBusyChange?.(false);
    }
  }

  return <form className="tw-form" onSubmit={submit} aria-busy={saving}>
    <fieldset disabled={saving}>
      <label htmlFor={formId + '-file'}>Certificate file</label>
      <input id={formId + '-file'} type="file" accept="image/*,application/pdf" required
        onChange={selectFile} aria-describedby={formId + '-formats'} />
      <p className="tw-help" id={formId + '-formats'}>Image or single-page PDF, up to 15 MB.</p>
      {processing && <p className="tw-help" role="status">Preparing preview…</p>}
      {asset && <img className="tw-upload-preview" src={asset.preview} alt="Selected certificate" />}
      <label htmlFor={formId + '-title'}>Title</label>
      <input id={formId + '-title'} name="title" required maxLength={100} placeholder="e.g. First funded account" />
      <div className="tw-form-pair">
        <div><label htmlFor={formId + '-firm'}>Prop firm</label>
          <input id={formId + '-firm'} value={firm} onChange={e => setFirm(e.target.value)} list={formId + '-firms'}
            required maxLength={100} readOnly={!!initialFirmName} autoComplete="off" />
          <datalist id={formId + '-firms'}>{firmNames.map(name => <option key={name} value={name} />)}</datalist>
        </div>
        <div><label htmlFor={formId + '-date'}>Milestone date</label>
          <input id={formId + '-date'} name="date" type="date" defaultValue={localToday()} />
        </div>
      </div>
      <label htmlFor={formId + '-category'}>Category</label>
      <select id={formId + '-category'} value={category} onChange={e => setCategory(e.target.value)}>
        {trophyCategories.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
      <label htmlFor={formId + '-note'}>Note <small>(optional)</small></label>
      <textarea id={formId + '-note'} name="description" rows={2} maxLength={500} />
    </fieldset>
    {error && <p role="alert" className="tw-error">{error}</p>}
    <div className="tw-form-actions">
      <button type="button" className="tw-button" onClick={onCancel} disabled={saving}>Cancel</button>
      <button type="submit" className="ws-primary" disabled={!asset || processing || saving}>{saving ? 'Saving…' : 'Save certificate'}</button>
    </div>
  </form>;
}
