'use client';

import { useState } from 'react';

export function CertificateImage({ trophy, eager = false }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const url = trophy.file_url;
  return <div className="tw-mat">
    {url && url !== failedUrl ? (
      <img src={url} alt={trophy.title} loading={eager ? 'eager' : 'lazy'} onError={() => setFailedUrl(url)} />
    ) : <span className="tw-unavailable">Certificate preview unavailable</span>}
  </div>;
}

export function CertificateActions({ trophy }) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  if (!trophy.file_url) return null;

  async function download() {
    setDownloading(true);
    setError('');
    try {
      const response = await fetch(trophy.file_url);
      if (!response.ok) throw new Error();
      const file = await response.blob();
      const type = file.type.split(';')[0];
      if (!type.startsWith('image/') && type !== 'application/pdf') throw new Error();
      const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1].split('+')[0];
      const name = trophy.title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').trim() || 'Certificate';
      const href = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = href;
      link.download = name + '.' + ext;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1500);
    } catch {
      setError('Download unavailable. Open the original to save a copy.');
    } finally {
      setDownloading(false);
    }
  }

  return <div className="tw-file-links">
    <a className="tw-button" href={trophy.file_url} target="_blank" rel="noopener noreferrer">Open original <span aria-hidden="true">↗</span></a>
    <button className="tw-button" type="button" onClick={download} disabled={downloading}>{downloading ? 'Downloading…' : 'Download file'} <span aria-hidden="true">↓</span></button>
    {error && <p role="status" className="tw-error">{error}</p>}
  </div>;
}
