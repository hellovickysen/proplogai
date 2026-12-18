"use client";

import { useState, useMemo, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import TradeTable from '@/components/trades/TradeTable';
import { pnlResult, pnlTones } from '@/lib/stats';
import DatePickerDropdown from '@/components/ui/DatePickerDropdown';

const field = 'w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm outline-none focus:border-cyan-400/60 sm:w-auto';
const PAGE_SIZE = 20;

/* ─── Custom themed dropdown (single-select) ──────────────── */
function FilterDropdown({ label, value, onChange, placeholder, options, counts, compact = false, className = '' }) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const ref = useRef(null);

  function toggleOpen() {
    if (open) { setOpen(false); return; }
    const rect = ref.current?.getBoundingClientRect();
    const requiredSpace = label === 'Emotion' && window.innerWidth < 640 ? 460 : 280;
    setOpenUp(!!rect && window.innerHeight - rect.bottom < requiredSpace);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [open]);

  const displayValue = value || placeholder;

  return (
    <div ref={ref} className={'relative min-w-0 ' + className}>
      <label className="mb-1 block font-mono text-xs uppercase tracking-wider text-white/50">{label}</label>
      <button
        type="button"
        onClick={toggleOpen}
        className={field + ' flex w-full cursor-pointer items-center justify-between gap-2 text-left sm:w-auto sm:min-w-[130px]'}
      >
        <span className={'truncate ' + (value ? 'text-white' : 'text-white/50')}>{displayValue}</span>
        <span className={'shrink-0 text-white/30 text-[10px] transition-transform ' + (open ? 'rotate-180' : '')}>&#9660;</span>
      </button>
      {open && (
        <div className={'absolute left-0 z-[1000] rounded-xl border border-white/10 bg-[#12121a] py-1 shadow-xl overflow-y-auto styled-scrollbar ' + (compact ? 'w-full min-w-0 max-h-48' : 'min-w-[200px] max-h-[min(16rem,calc(100vh-10rem))]') + ' ' + (openUp ? 'bottom-full mb-1' : 'top-full mt-1')}>
          <button
            type="button"
            onClick={() => { onChange(''); setOpen(false); }}
            className={'flex w-full items-center whitespace-nowrap px-3.5 py-2 text-sm transition-colors ' +
              (!value ? 'bg-cyan-500/15 text-cyan-300 font-semibold' : 'text-white/70 hover:bg-white/[0.06] hover:text-white')}
          >
            {placeholder}
          </button>
          {options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => { onChange(opt); setOpen(false); }}
              className={'flex w-full items-center justify-between px-3.5 py-2 text-left text-sm transition-colors ' +
                (compact ? '' : 'whitespace-nowrap ') +
                (opt === value ? 'bg-cyan-500/15 text-cyan-300 font-semibold' : 'text-white/70 hover:bg-white/[0.06] hover:text-white')}
            >
              <span className="min-w-0 break-words">{opt}</span>
              {counts && counts[opt] != null && (
                <span className="ml-3 font-mono text-[11px] text-white/30">{counts[opt]}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Themed calendar dropdown (single date) ───────────────── */
function LegacyDateFilterDropdown({ label, value, onChange }) {
  const [open, setOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => value ? new Date(value + 'T00:00:00') : new Date());
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    if (value) setViewDate(new Date(value + 'T00:00:00'));
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [open, value]);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const selected = value ? new Date(value + 'T00:00:00') : null;
  const monthLabel = viewDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const displayValue = selected ? selected.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Select date';

  function selectDay(day) {
    onChange(year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0'));
    setOpen(false);
  }

  return (
    <div ref={ref} className="relative">
      <label className="mb-1 block font-mono text-xs uppercase tracking-wider text-white/50">{label}</label>
      <button type="button" onClick={() => setOpen((o) => !o)} className={field + ' flex w-full cursor-pointer items-center justify-between gap-2 text-left sm:w-auto sm:min-w-[150px]'}>
        <span className={value ? 'text-white' : 'text-white/50'}>{displayValue}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0 text-white/40"><rect x="3" y="4" width="18" height="17" rx="2" /><path d="M8 2v4M16 2v4M3 10h18" /></svg>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-30 mt-1 w-[280px] rounded-xl border border-white/10 bg-[#12121a] p-3 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <button type="button" onClick={() => setViewDate(new Date(year, month - 1, 1))} className="grid h-8 w-8 place-items-center rounded-lg text-lg text-white/60 hover:bg-white/[0.08] hover:text-white">&#8249;</button>
            <span className="text-sm font-semibold text-white/85">{monthLabel}</span>
            <button type="button" onClick={() => setViewDate(new Date(year, month + 1, 1))} className="grid h-8 w-8 place-items-center rounded-lg text-lg text-white/60 hover:bg-white/[0.08] hover:text-white">&#8250;</button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center font-mono text-[10px] text-white/35">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <span key={day} className="py-1">{day}</span>)}
            {Array.from({ length: firstDay }).map((_, i) => <span key={'blank-' + i} />)}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
              const isSelected = selected && selected.getFullYear() === year && selected.getMonth() === month && selected.getDate() === day;
              const isToday = new Date().getFullYear() === year && new Date().getMonth() === month && new Date().getDate() === day;
              return <button key={day} type="button" onClick={() => selectDay(day)} className={'h-8 rounded-lg text-xs transition-colors ' + (isSelected ? 'bg-cyan-400 text-[#08080f] font-bold' : isToday ? 'border border-cyan-400/40 text-cyan-300 hover:bg-cyan-400/10' : 'text-white/70 hover:bg-white/[0.08] hover:text-white')}>{day}</button>;
            })}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2">
            <button type="button" onClick={() => { onChange(''); setOpen(false); }} className="text-xs text-white/45 hover:text-white/70">Clear</button>
            <button type="button" onClick={() => { const today = new Date(); setViewDate(today); onChange(today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0')); setOpen(false); }} className="text-xs font-semibold text-cyan-300 hover:text-cyan-200">Today</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Multi-select dropdown (toggle tags on/off) ──────────── */
function MultiFilterDropdown({ label, selected, onChange, placeholder, options, counts, compact = false }) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const ref = useRef(null);

  function toggleOpen() {
    if (open) { setOpen(false); return; }
    const rect = ref.current?.getBoundingClientRect();
    const requiredSpace = window.innerWidth < 640 ? (compact ? 280 : 520) : 360;
    setOpenUp(!!rect && window.innerHeight - rect.bottom < requiredSpace);
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [open]);

  const toggle = (opt) => {
    if (selected.includes(opt)) {
      onChange(selected.filter((s) => s !== opt));
    } else {
      onChange([...selected, opt]);
    }
  };

  return (
    <div ref={ref} className="relative">
      <label className="mb-1 block font-mono text-xs uppercase tracking-wider text-white/50">{label}</label>
      <button
        type="button"
        onClick={toggleOpen}
        className={field + ' flex w-full cursor-pointer items-center justify-between gap-2 text-left sm:w-auto sm:min-w-[130px]'}
      >
        {selected.length > 0 ? (
          <span className="flex items-center gap-1 text-white">
            <span className="truncate max-w-[80px]">{selected[0]}</span>
            {selected.length > 1 && (
              <span className="rounded-full bg-cyan-500/20 px-1.5 text-[10px] font-bold text-cyan-300">+{selected.length - 1}</span>
            )}
          </span>
        ) : (
          <span className="text-white/50">{placeholder}</span>
        )}
        <span className={'text-white/30 text-[10px] transition-transform ' + (open ? 'rotate-180' : '')}>&#9660;</span>
      </button>
      {/* Selected pills below the button */}
      {!compact && selected.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-1">
          {selected.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full border border-cyan-400/20 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-200"
            >
              {tag}
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); toggle(tag); }}
                className="ml-0.5 text-cyan-300/60 hover:text-cyan-200 text-xs leading-none"
              >
                &times;
              </button>
            </span>
          ))}
        </div>
      )}
      {open && (
        <div className={'absolute left-0 z-[1000] rounded-xl border border-white/10 bg-[#12121a] py-1 shadow-xl overflow-y-auto styled-scrollbar ' + (compact ? 'w-full min-w-0 max-h-48' : 'min-w-[200px] max-h-[min(16rem,calc(100vh-10rem))]') + ' ' + (openUp ? 'bottom-full mb-1' : 'top-full mt-1')}>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => { onChange([]); setOpen(false); }}
              className="flex w-full items-center whitespace-nowrap px-3.5 py-2 text-sm text-white/40 hover:bg-white/[0.06] hover:text-white/70 border-b border-white/5"
            >
              Clear all
            </button>
          )}
          {options.map((opt) => {
            const isSelected = selected.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggle(opt)}
                className={'flex w-full items-center gap-2.5 whitespace-nowrap px-3.5 py-2 text-sm transition-colors ' +
                  (isSelected ? 'bg-cyan-500/15 text-cyan-300 font-semibold' : 'text-white/70 hover:bg-white/[0.06] hover:text-white')}
              >
                <span className={'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-all ' +
                  (isSelected ? 'border-cyan-400 bg-cyan-400' : 'border-white/30 bg-transparent')}>
                  {isSelected && (
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="#08080f" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
                  )}
                </span>
                <span className="flex-1 text-left">{opt}</span>
                {counts && counts[opt] != null && (
                  <span className="ml-2 font-mono text-[11px] text-white/30">{counts[opt]}</span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* Helpers: persist filters in sessionStorage so they survive page navigation */
const FILTER_KEY = 'proplog_trade_filters';
function loadSavedFilters() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(FILTER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
function saveFilters(obj) {
  if (typeof window === 'undefined') return;
  try { sessionStorage.setItem(FILTER_KEY, JSON.stringify(obj)); } catch {}
}

export default function TradeFilters({ trades, prefs }) {
  const searchParams = useSearchParams();
  const urlEmotion = searchParams.get('emotion') || '';
  const urlSetup = searchParams.get('setup') || '';
  const urlSession = searchParams.get('session') || '';
  const urlTag = searchParams.get('tag') || '';
  const urlResult = searchParams.get('result') || '';
  const highlightTradeId = searchParams.get('tradeId') || '';

  const hasUrlParams = !!(urlResult || urlSetup || urlSession || urlEmotion || urlTag);
  const [filtersRestored, setFiltersRestored] = useState(false);
  const [result, setResult] = useState(urlResult || 'all');
  const [setupFilter, setSetupFilter] = useState(urlSetup);
  const [emotionFilter, setEmotionFilter] = useState('');
  const [sessionFilter, setSessionFilter] = useState(urlSession);
  const [tagFilter, setTagFilter] = useState([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [hasLesson, setHasLesson] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [page, setPage] = useState(1);

  /* Refs to ensure URL params are only applied once (not re-applied after clear) */
  const emotionUrlApplied = useRef(false);
  const tagUrlApplied = useRef(false);

  /* Scroll to highlighted trade on mount */
  useEffect(() => {
    if (highlightTradeId) {
      setTimeout(() => {
        const matches = document.querySelectorAll('[data-trade-id="' + CSS.escape(highlightTradeId) + '"]');
        const el = Array.from(matches).find(row => row.getClientRects().length > 0);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.classList.add('ring-2', 'ring-violet-400/50', 'bg-violet-400/[0.06]');
          setTimeout(() => {
            el.classList.remove('ring-2', 'ring-violet-400/50', 'bg-violet-400/[0.06]');
          }, 3000);
        }
      }, 300);
    }
  }, [highlightTradeId]);

  const setupOptions = useMemo(() => {
    const fromPrefs = (prefs && prefs.custom_setups) || [];
    // Multi-setup: split comma-joined setup names from trades
    const fromTrades = trades.flatMap((t) => {
      if (!t.setup) return [];
      return t.setup.split(', ').filter(Boolean);
    });
    return [...new Set([...fromPrefs, ...fromTrades])].sort();
  }, [trades, prefs]);

  const emotionOptions = useMemo(() => {
    const fromPrefs = (prefs && prefs.custom_emotions) || [];
    const fromTrades = trades.flatMap((t) => (t._journal && t._journal.emotions) || []);
    return [...new Set([...fromPrefs, ...fromTrades])].sort();
  }, [trades, prefs]);

  const sessionOptions = useMemo(() => {
    const sessions = trades.map((t) => t.session).filter(Boolean);
    return [...new Set(sessions)].sort();
  }, [trades]);

  const tagOptions = useMemo(() => {
    const fromTrades = trades.flatMap((t) => (t._journal && t._journal.tags) || []);
    return [...new Set(fromTrades)].sort();
  }, [trades]);

  // Usage counts for filter dropdowns
  const setupCounts = useMemo(() => {
    const counts = {};
    trades.forEach((t) => {
      if (!t.setup) return;
      t.setup.split(', ').filter(Boolean).forEach((s) => {
        counts[s] = (counts[s] || 0) + 1;
      });
    });
    return counts;
  }, [trades]);

  const tagCounts = useMemo(() => {
    const counts = {};
    trades.forEach((t) => {
      const tags = (t._journal && t._journal.tags) || [];
      tags.forEach((tag) => { counts[tag] = (counts[tag] || 0) + 1; });
    });
    return counts;
  }, [trades]);

  const emotionCounts = useMemo(() => {
    const counts = {};
    trades.forEach((t) => {
      const emotions = (t._journal && t._journal.emotions) || [];
      emotions.forEach((em) => { counts[em] = (counts[em] || 0) + 1; });
    });
    return counts;
  }, [trades]);

  const sessionCounts = useMemo(() => {
    const counts = {};
    trades.forEach((t) => {
      if (t.session) counts[t.session] = (counts[t.session] || 0) + 1;
    });
    return counts;
  }, [trades]);

  // Read browser-only preferences after hydration. A linked filter takes priority.
  useEffect(() => {
    if (filtersRestored) return;
    const saved = hasUrlParams ? null : loadSavedFilters();
    if (saved) {
      setResult(saved.result || 'all');
      setSetupFilter(saved.setupFilter || '');
      setSessionFilter(saved.sessionFilter || '');
      setTagFilter(Array.isArray(saved.tagFilter) ? saved.tagFilter : []);
      setDateFrom(saved.dateFrom || '');
      setDateTo(saved.dateTo || '');
      setHasLesson(Boolean(saved.hasLesson));
      setFavoritesOnly(Boolean(saved.favoritesOnly));
      if (emotionOptions.includes(saved.emotionFilter)) setEmotionFilter(saved.emotionFilter);
    }
    setFiltersRestored(true);
  }, [filtersRestored, hasUrlParams, emotionOptions]);

  /* Resolve URL params to actual stored values — only once per mount */
  useEffect(() => {
    if (urlEmotion && emotionOptions.length > 0 && !emotionUrlApplied.current) {
      const match = emotionOptions.find(e => e.toLowerCase() === urlEmotion.toLowerCase());
      if (match) {
        setEmotionFilter(match);
        emotionUrlApplied.current = true;
      }
    }
  }, [urlEmotion, emotionOptions]);

  /* Backward compat: single ?tag= URL param seeds the multi-tag array — only once */
  useEffect(() => {
    if (urlTag && tagOptions.length > 0 && !tagUrlApplied.current) {
      const match = tagOptions.find(t => t.toLowerCase() === urlTag.toLowerCase());
      if (match) {
        setTagFilter([match]);
        tagUrlApplied.current = true;
      }
    }
  }, [urlTag, tagOptions]);

  /* Persist filters to sessionStorage on change */
  useEffect(() => {
    if (!filtersRestored) return;
    saveFilters({ result, setupFilter, emotionFilter, sessionFilter, tagFilter, dateFrom, dateTo, hasLesson, favoritesOnly });
  }, [filtersRestored, result, setupFilter, emotionFilter, sessionFilter, tagFilter, dateFrom, dateTo, hasLesson, favoritesOnly]);

  /* Stamp absolute trade number BEFORE filtering so it survives filters */
  const numberedTrades = useMemo(() =>
    trades.map((t, i) => ({ ...t, _tradeNum: trades.length - i })),
    [trades]
  );

  const filtered = useMemo(() => {
    return numberedTrades.filter((t) => {
      // Result filter
      if (result === 'win' && pnlResult(t.pnl) !== pnlTones.gain) return false;
      if (result === 'loss' && pnlResult(t.pnl) !== pnlTones.loss) return false;

      // Setup filter — match any of the trade's setups
      if (setupFilter) {
        const tradeSetups = t.setup ? t.setup.split(', ') : [];
        if (!tradeSetups.includes(setupFilter)) return false;
      }

      // Emotion filter
      if (emotionFilter) {
        const emotions = (t._journal && t._journal.emotions) || [];
        if (!emotions.includes(emotionFilter)) return false;
      }

      // Session filter
      if (sessionFilter) {
        if (t.session !== sessionFilter) return false;
      }

      // Tag filter — multi-select, match ANY selected tag
      if (tagFilter.length > 0) {
        const tags = (t._journal && t._journal.tags) || [];
        if (!tagFilter.some((tf) => tags.includes(tf))) return false;
      }

      // Has lesson filter
      if (hasLesson) {
        if (!t._journal || !t._journal.hasLesson) return false;
      }

      // Favorites
      if (favoritesOnly && !t.is_favorite) return false;

      // Date range
      const tDate = t.trade_date || (t.closed_at || t.created_at || '').slice(0, 10);
      if (dateFrom && tDate < dateFrom) return false;
      if (dateTo && tDate > dateTo) return false;

      return true;
    });
  }, [numberedTrades, result, setupFilter, emotionFilter, sessionFilter, tagFilter, hasLesson, favoritesOnly, dateFrom, dateTo]);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [result, setupFilter, emotionFilter, sessionFilter, tagFilter, hasLesson, favoritesOnly, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginatedTrades = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasFilters = result !== 'all' || setupFilter || emotionFilter || sessionFilter || tagFilter.length > 0 || hasLesson || favoritesOnly || dateFrom || dateTo;
  const activeFilterCount = [setupFilter, emotionFilter, sessionFilter, tagFilter.length > 0, hasLesson, favoritesOnly, dateFrom, dateTo].filter(Boolean).length;

  const resultButtons = [
    { v: 'all', l: 'All' },
    { v: 'win', l: 'Wins' },
    { v: 'loss', l: 'Losses' },
  ].map((o) => (
    <button
      key={o.v}
      onClick={() => setResult(o.v)}
      className={'rounded-lg border px-3 py-2.5 text-xs font-semibold ' + (result === o.v ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-300' : 'border-white/10 bg-black/30 text-white/55')}
    >
      {o.l}
    </button>
  ));

  return (
    <div>
      {/* ── Desktop: single-row flex-wrap with all filters inline ── */}
      <div className="mb-4 hidden sm:flex sm:flex-wrap sm:items-end sm:gap-3">
        {/* Result */}
        <div>
          <label className="mb-1 block font-mono text-xs uppercase tracking-wider text-white/50">Result</label>
          <div className="flex gap-1">{resultButtons}</div>
        </div>
        <FilterDropdown label="Setup" value={setupFilter} onChange={setSetupFilter} placeholder="All setups" options={setupOptions} counts={setupCounts} />
        <FilterDropdown label="Emotion" value={emotionFilter} onChange={setEmotionFilter} placeholder="All emotions" options={emotionOptions} counts={emotionCounts} />
        <FilterDropdown label="Session" value={sessionFilter} onChange={setSessionFilter} placeholder="All sessions" options={sessionOptions} counts={sessionCounts} />
        {tagOptions.length > 0 && (
          <MultiFilterDropdown label="Tags" selected={tagFilter} onChange={setTagFilter} placeholder="All tags" options={tagOptions} counts={tagCounts} />
        )}
        <div className="flex items-end pb-0.5">
          <button type="button" onClick={() => setFavoritesOnly(v => !v)} className={'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 transition-all ' + (favoritesOnly ? 'border-amber-400/40 bg-amber-400/[0.08] text-amber-300' : 'border-white/10 bg-black/30 text-white/55 hover:border-white/20')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill={favoritesOnly ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 2.75 5.57 6.15.89-4.45 4.33 1.05 6.12L12 17.02l-5.5 2.89 1.05-6.12L3.1 9.46l6.15-.89L12 3Z" /></svg>
            <span className="text-xs font-semibold">Favorites</span>
          </button>
        </div>
        <div className="flex items-end pb-0.5">
          <button type="button" onClick={() => setHasLesson(v => !v)} className={'flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2.5 transition-all ' + (hasLesson ? 'border-violet-400/30 bg-violet-400/[0.08]' : 'border-white/10 bg-black/30 hover:border-white/20')}>
            <span className={'flex h-4 w-4 items-center justify-center rounded border transition-all ' + (hasLesson ? 'border-violet-400 bg-violet-400' : 'border-white/30 bg-transparent')}>
              {hasLesson && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#08080f" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>}
            </span>
            <span className={'text-xs font-semibold ' + (hasLesson ? 'text-violet-300' : 'text-white/55')}>Has lesson</span>
          </button>
        </div>
        <DatePickerDropdown label="From" value={dateFrom} onChange={setDateFrom} className="sm:w-auto sm:min-w-[150px]" />
        <DatePickerDropdown label="To" value={dateTo} onChange={setDateTo} className="sm:w-auto sm:min-w-[150px]" />
        {hasFilters && (
          <button onClick={() => { setResult('all'); setSetupFilter(''); setEmotionFilter(''); setSessionFilter(''); setTagFilter([]); setHasLesson(false); setFavoritesOnly(false); setDateFrom(''); setDateTo(''); }} className="rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-2.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-colors">Clear filters</button>
        )}
      </div>

      {/* ── Mobile: tabs + collapsible filters ── */}
      <div className="sm:hidden">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex gap-1">{resultButtons}</div>
          <button
            onClick={() => setFiltersOpen(o => !o)}
            className={'flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-all ' +
              (activeFilterCount > 0 || filtersOpen ? 'border-violet-400/30 bg-violet-400/[0.08] text-violet-300' : 'border-white/10 bg-black/30 text-white/55')}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z" /></svg>
            Filters
            {activeFilterCount > 0 && <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-violet-400 px-1 text-[10px] font-bold text-[#08080f]">{activeFilterCount}</span>}
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={'transition-transform ' + (filtersOpen ? 'rotate-180' : '')}><path d="M6 9l6 6 6-6" /></svg>
          </button>
        </div>
        {filtersOpen && (
          <div className="mb-4 grid grid-cols-2 items-end gap-2 [&>div>button]:h-11 [&>div>button>span:first-child]:truncate">
            <FilterDropdown label="Setup" value={setupFilter} onChange={setSetupFilter} placeholder="All setups" options={setupOptions} compact />
            <FilterDropdown label="Emotion" value={emotionFilter} onChange={setEmotionFilter} placeholder="All emotions" options={emotionOptions} compact />
            <FilterDropdown label="Session" value={sessionFilter} onChange={setSessionFilter} placeholder="All sessions" options={sessionOptions} compact className={tagOptions.length === 0 ? 'col-span-2' : ''} />
            {tagOptions.length > 0 && <MultiFilterDropdown label="Tags" selected={tagFilter} onChange={setTagFilter} placeholder="All tags" options={tagOptions} counts={tagCounts} compact />}
            <DatePickerDropdown label="From" value={dateFrom} onChange={setDateFrom} className="min-w-0" />
            <DatePickerDropdown label="To" value={dateTo} onChange={setDateTo} className="min-w-0" />
            <button type="button" aria-pressed={favoritesOnly} onClick={() => setFavoritesOnly(v => !v)} className={'flex h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-3 transition-all ' + (favoritesOnly ? 'border-amber-400/40 bg-amber-400/[0.08] text-amber-300' : 'border-white/10 bg-black/30 text-white/55 hover:border-white/20')}>
              <svg aria-hidden="true" className="shrink-0" width="14" height="14" viewBox="0 0 24 24" fill={favoritesOnly ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 2.75 5.57 6.15.89-4.45 4.33 1.05 6.12L12 17.02l-5.5 2.89 1.05-6.12L3.1 9.46l6.15-.89L12 3Z" /></svg>
              <span className="text-xs font-semibold">Favorites</span>
            </button>
            <button type="button" aria-pressed={hasLesson} onClick={() => setHasLesson(v => !v)} className={'flex h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border px-3 transition-all ' + (hasLesson ? 'border-violet-400/30 bg-violet-400/[0.08]' : 'border-white/10 bg-black/30 hover:border-white/20')}>
              <span className={'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-all ' + (hasLesson ? 'border-violet-400 bg-violet-400' : 'border-white/30 bg-transparent')}>
                {hasLesson && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#08080f" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>}
              </span>
              <span className={'text-xs font-semibold ' + (hasLesson ? 'text-violet-300' : 'text-white/55')}>Has lesson</span>
            </button>
            {hasFilters && (
              <button onClick={() => { setResult('all'); setSetupFilter(''); setEmotionFilter(''); setSessionFilter(''); setTagFilter([]); setHasLesson(false); setFavoritesOnly(false); setDateFrom(''); setDateTo(''); setFiltersOpen(false); }} className="col-span-2 rounded-lg border border-cyan-400/40 bg-cyan-500/10 px-3 py-2.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 transition-colors">Clear filters</button>
            )}
          </div>
        )}
      </div>

      {/* Count */}
      {hasFilters && (
        <p className="mb-3 font-mono text-xs text-white/55">
          Showing {filtered.length} of {trades.length} trades
        </p>
      )}

      <TradeTable rows={paginatedTrades} totalCount={trades ? trades.length : 0} />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
          <span className="font-mono text-xs text-white/40">
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => { setPage(1); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={page === 1}
              className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-white/50 transition-colors hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              &laquo;
            </button>
            <button
              onClick={() => { setPage(p => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={page === 1}
              className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-white/50 transition-colors hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              &lsaquo; Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .reduce((acc, p, i, arr) => {
                if (i > 0 && p - arr[i - 1] > 1) acc.push('...');
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                p === '...' ? (
                  <span key={'dot-' + i} className="px-1 text-xs text-white/25">...</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                    className={'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ' +
                      (p === page
                        ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
                        : 'border-white/10 text-white/50 hover:bg-white/[0.06]')}
                  >
                    {p}
                  </button>
                )
              )}
            <button
              onClick={() => { setPage(p => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={page === totalPages}
              className="rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-white/50 transition-colors hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Next &rsaquo;
            </button>
            <button
              onClick={() => { setPage(totalPages); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              disabled={page === totalPages}
              className="rounded-lg border border-white/10 px-2 py-1.5 text-xs text-white/50 transition-colors hover:bg-white/[0.06] disabled:opacity-30 disabled:cursor-not-allowed"
            >
              &raquo;
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
