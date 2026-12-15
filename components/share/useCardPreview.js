'use client';

import { useEffect, useState } from 'react';

export default function useCardPreview(cardRef, format) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    async function render() {
      try {
        const { default: capture } = await import('html2canvas');
        await document.fonts?.ready;
        const card = cardRef.current;
        if (!current || !card) return;
        const images = card.querySelectorAll('[data-share-art], [data-share-logo]');
        await Promise.all(Array.from(images, image => image.decode()));
        if (!current) return;
        const canvas = await capture(card, {
          scale: 3, useCORS: true, backgroundColor: '#0b1422', logging: false,
        });
        if (current) setResult({ format, attempt, canvas, url: canvas.toDataURL('image/png') });
      } catch {
        if (current) setResult({ format, attempt, error: true });
      }
    }
    render();
    return () => { current = false; };
  }, [cardRef, format, attempt]);

  const ready = result?.format === format && result.attempt === attempt ? result : null;
  return { canvas: ready?.canvas, previewUrl: ready?.url, rendering: !ready, retry: () => setAttempt(n => n + 1) };
}
