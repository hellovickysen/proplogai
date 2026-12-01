'use client';

import { Children, useEffect, useRef, useState } from 'react';

export default function SessionWalkthrough({ chapters, children }) {
  const runway = useRef(null);
  const frame = useRef(null);
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState(0);
  const count = chapters.length;

  useEffect(() => {
    const page = runway.current.closest('main');
    const fits = window.matchMedia('(min-width: 320px) and (min-height: 660px), (min-width: 800px) and (min-height: 560px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    function configure() {
      setPinned(fits.matches && !reduced.matches && page.dataset.motion === 'on'
        && 'IntersectionObserver' in window && 'ResizeObserver' in window && CSS.supports('position', 'sticky'));
    }
    const observer = new MutationObserver(configure);
    observer.observe(page, { attributes: true, attributeFilter: ['data-motion'] });
    fits.addEventListener('change', configure);
    reduced.addEventListener('change', configure);
    configure();
    return () => {
      observer.disconnect();
      fits.removeEventListener('change', configure);
      reduced.removeEventListener('change', configure);
    };
  }, []);

  useEffect(() => {
    if (!pinned) return;
    const track = runway.current;
    const stage = frame.current;
    let animationFrame = 0;
    function update() {
      animationFrame = 0;
      const bounds = track.getBoundingClientRect();
      const distance = Math.max(1, bounds.height - stage.offsetHeight);
      const progress = Math.max(0, Math.min(1, -bounds.top / distance));
      setActive(Math.min(count - 1, Math.floor(progress * count)));
      stage.style.setProperty('--read-progress', progress);
    }
    function scheduleUpdate() {
      if (!animationFrame) animationFrame = window.requestAnimationFrame(update);
    }
    const visibility = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener('scroll', scheduleUpdate, { passive: true });
      } else {
        window.removeEventListener('scroll', scheduleUpdate);
      }
      scheduleUpdate();
    }, { rootMargin: '100px' });
    visibility.observe(track);
    const resize = new ResizeObserver(scheduleUpdate);
    resize.observe(stage);
    update();
    return () => {
      visibility.disconnect();
      resize.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.cancelAnimationFrame(animationFrame);
    };
  }, [pinned, count]);

  function goTo(index) {
    const bounds = runway.current.getBoundingClientRect();
    const start = window.scrollY + bounds.top;
    const distance = bounds.height - frame.current.offsetHeight;
    window.scrollTo({ top: start + distance * (index + 0.5) / count, behavior: 'instant' });
  }

  function onStepKey(event, index) {
    const targets = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: count - 1 };
    if (!(event.key in targets)) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(count - 1, targets[event.key]));
    event.currentTarget.parentElement.children[next].focus({ preventScroll: true });
    goTo(next);
  }

  return (
    <section id="how-it-works" className="session-runway" ref={runway} data-pinned={pinned} aria-labelledby="session-heading">
      <div className="session-stage" ref={frame}>
        <div className="session-inner">
          <header className="session-header">
            <div className="story-kicker"><i />Inside a session review</div>
            <h2 id="session-heading">What happened <em>after the loss?</em></h2>
            <p>Follow one trader’s re-entry from the first loss to the rule they write for the next session.</p>
          </header>
          <div className="session-layout">
            {pinned && <nav className="session-steps" aria-label="Session review steps">
              {chapters.map((chapter, i) => (
                <button key={chapter.label} type="button" aria-label={chapter.label}
                  aria-current={i === active ? 'step' : undefined} aria-controls={'review-stage-' + (i + 1)}
                  onKeyDown={event => onStepKey(event, i)} onClick={() => goTo(i)}>
                  <span className="step-index" aria-hidden="true">{'0' + (i + 1)}</span>
                  <span className="step-label"><b>{chapter.label}</b><small>{chapter.short}</small></span>
                </button>
              ))}
            </nav>}
            <div className="session-scenes">
              {Children.map(children, (panel, i) => (
                <article id={'review-stage-' + (i + 1)} hidden={pinned && active !== i} aria-labelledby={'review-title-' + i}>
                  <div className="session-copy">
                    <h3 id={'review-title-' + i}>{chapters[i].label}</h3>
                    <p>{chapters[i].copy}</p>
                  </div>
                  {panel}
                </article>
              ))}
            </div>
          </div>
        </div>
        {pinned && <span className="session-meter" aria-hidden="true" />}
      </div>
    </section>
  );
}
