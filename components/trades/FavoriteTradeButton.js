"use client";

import { useState, useTransition } from 'react';
import { toggleTradeFavorite } from '@/app/dashboard/trades/actions';

export default function FavoriteTradeButton({ tradeId, initialFavorite = false }) {
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    const nextFavorite = !isFavorite;
    setIsFavorite(nextFavorite);

    startTransition(async () => {
      const result = await toggleTradeFavorite(tradeId, nextFavorite);
      if (result?.error) setIsFavorite(!nextFavorite);
    });
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={isPending}
      aria-label="Save trade"
      aria-pressed={isFavorite}
      title={isFavorite ? 'Remove from saved trades' : 'Save trade'}
      className="studio-trade-action disabled:cursor-wait disabled:opacity-60"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill={isFavorite ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 3h12v18l-6-4-6 4V3z" />
      </svg>
    </button>
  );
}
