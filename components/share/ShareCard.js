'use client';

import { forwardRef } from 'react';
import { fmtMoney, pnlResult } from '@/lib/stats';
import styles from './ShareCard.module.css';

const gainDesigns = [
  { image: 'bull', layout: 'animal' },
  { image: 'rocket-rise', layout: 'top' },
  { image: 'rocket-launch', layout: 'bottom' },
];

const lossDesigns = [
  { image: 'bear', layout: 'animal' },
  { image: 'rocket-fall', layout: 'top' },
  { image: 'rocket-landing', layout: 'bottom' },
];

const flatDesigns = [...gainDesigns, ...lossDesigns];

export function pickShareDesign(pnl) {
  const { sign } = pnlResult(pnl);
  const designs = sign === '+' ? gainDesigns : sign === '-' ? lossDesigns : flatDesigns;
  return designs[Math.floor(Math.random() * designs.length)];
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  });
}

const ShareCard = forwardRef(function ShareCard({ type, data, quote, design }, ref) {
  const { sign } = pnlResult(data.pnl);
  const tone = sign === '+' ? 'gain' : sign === '-' ? 'loss' : 'flat';
  const [whole, cents] = fmtMoney(data.pnl).replace(/^-/, '−').split('.');
  const headlineSize = Math.min(72, Math.floor(600 / (whole.length + (cents ? 2.2 : 0))));
  const direction = data.direction?.trim().toLowerCase();
  const side = direction === 'long' ? '↑ Long' : direction === 'short' ? '↓ Short' : '';
  const label = data.pair ? [data.pair, side].filter(Boolean).join('  ') :
    type === 'daily' ? 'Today’s P&L' : type === 'total' ? 'Total P&L' : 'Trade P&L';
  const date = formatDate(data.date || data.trade_date);
  const cleanQuote = quote?.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u, '').trim();
  const { avatarUrl, fullName } = data;

  return (
    <div ref={ref} className={styles.card} data-design={design.image} data-layout={design.layout} data-tone={tone}>
      <img data-share-art className={styles.art} src={'/share-patterns/' + design.image + '.webp'} alt="" width="480" height="480" />

      <header className={styles.header}>
        <div className={styles.brand}>
          <img data-share-logo src="/share-patterns/logo.png" width="32" height="32" alt="" />
          <div className={styles.brandText}>
            <strong>PropLogAI</strong>
            {date && <span>{date}</span>}
          </div>
        </div>
        {(fullName || avatarUrl) && (
          <div className={styles.profile}>
            {avatarUrl ? <img src={avatarUrl} width="28" height="28" alt="" /> :
              <span className={styles.initial}>{fullName[0].toUpperCase()}</span>}
            {fullName && <span className={styles.profileName}>{fullName}</span>}
          </div>
        )}
      </header>

      <div className={styles.result}>
        <div className={styles.label}>{label}</div>
        <div className={styles.amount} style={{ fontSize: headlineSize }}>
          {whole}{cents && <span>.{cents}</span>}
        </div>
      </div>

      {cleanQuote && <p className={styles.quote}>“{cleanQuote}”</p>}

      {(data.entry_price != null || data.exit_price != null) && (
        <dl className={styles.prices}>
          {data.entry_price != null && <div><dt>Entry</dt><dd>{String(data.entry_price)}</dd></div>}
          {data.exit_price != null && <div><dt>Exit</dt><dd>{String(data.exit_price)}</dd></div>}
        </dl>
      )}

      <footer className={styles.footer}>proplogai.com</footer>
    </div>
  );
});

export default ShareCard;
