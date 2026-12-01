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
        if (!current || !cardRef.current) return;
        const canvas = await capture(cardRef.current, {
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
