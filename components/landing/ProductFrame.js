'use client';

import Image from 'next/image';
import { useRef } from 'react';

export default function ProductFrame({ title, scope, image, alt, width, height, detail, stats = [], tone = 'cyan', order = '', chart = false, compact = false }) {
  const viewer = useRef(null);
  const trigger = useRef(null);
  const src = '/landing/demo/' + image;

  function enlarge(event) {
    if (!viewer.current?.showModal || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    viewer.current.showModal();
  }

  return (
    <figure className={'product-frame ' + order} data-tone={tone} data-reveal data-chart-reveal={chart || undefined}>
      <figcaption><span className="screen-lights" aria-hidden="true"><i /><i /><i /></span><b>{title}</b><small>{scope}</small></figcaption>
      {stats.length > 0 && <dl className="screen-stats">{stats.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}</dl>}
      <a className={'screen-open' + (compact ? ' compact-screen' : '')} ref={trigger} href={src} target="_blank" rel="noopener" onClick={enlarge}
        aria-label={'Enlarge ' + title + ' screenshot'} aria-haspopup="dialog">
        <Image className="product-image" src={src} alt={alt} width={width} height={height} unoptimized />
        <span className="screen-zoom" aria-hidden="true">⤢</span>
      </a>
      <p className="screen-detail">{detail}</p>
      <dialog ref={viewer} className="screen-dialog" aria-label={title + ' enlarged screenshot'}
        onClose={() => trigger.current?.focus({preventScroll: true})}
        onClick={event => { if (event.target === viewer.current) viewer.current.close(); }}>
        <div className="dialog-top"><b>{title} · {scope}</b><button type="button" onClick={() => viewer.current.close()}>Close ×</button></div>
        <div className="dialog-pan" tabIndex={0} role="region" aria-label="Full-size screenshot">
          <Image src={src} alt={alt} width={width} height={height} unoptimized />
        </div>
      </dialog>
    </figure>
  );
}
