'use client';

import { useEffect, useRef, useState } from 'react';
import s from '../../redwick.module.css';

const widgetUrl = 'https://cdn.razorpay.com/static/widget/subscription-button.js';

export default function RazorpayForm({buttonId, plan}) {
  const checkout = useRef(null);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  async function copyPlan() {
    setCopyFailed(false);
    setCopied(false);
    const link = new URL(window.location.pathname, window.location.origin);
    try {
      await navigator.clipboard.writeText(link.href);
      setCopied(true);
    } catch {
      setCopyFailed(true);
    }
  }

  useEffect(() => {
    const form = checkout.current;
    setStatus('loading');
    const script = document.createElement('script');
    script.src = widgetUrl;
    script.fetchPriority = 'high';
    script.setAttribute('data-subscription_button_id', buttonId);
    script.setAttribute('data-button_theme', 'brand-color');
    script.async = true;
    // Razorpay can load its price button but fail to display the buyer form.
    let checkTimer;
    let frameObserver;
    function stopWatching() {
      clearTimeout(checkTimer);
      frameObserver?.disconnect();
    }

    function onBuy(event) {
      if (!event.target.closest('button, input[type="submit"]')) return;
      stopWatching();
      setStatus('opening');
      const inspect = () => {
        // The provider can mount the buyer frame beside the form, directly in the page.
        const frame = document.querySelector('iframe[title="payment-form"]');
        if (!frame) return;
        const {width, height} = frame.getBoundingClientRect();
        if (width > 0 && height > 0 && getComputedStyle(frame).visibility === 'visible') {
          stopWatching();
          setStatus('ready');
        }
      };
      frameObserver = new MutationObserver(inspect);
      frameObserver.observe(document.body, {
        subtree:true, childList:true, attributes:true, attributeFilter:['style','class','hidden'],
      });
      checkTimer = setTimeout(() => {
        setStatus('stalled');
        inspect();
      }, 12000);
      inspect();
    }

    form.addEventListener('click', onBuy, true);
    const timer = setTimeout(() => {
      // A slow script may still finish; keep watching for its real button.
      setStatus(current => current === 'fetchingPlan' ? 'waitingForPlan' : 'slow');
    }, 18000);
    const observer = new MutationObserver(() => {
      if (form.querySelector('button, input[type="submit"]')) {
        clearTimeout(timer);
        setStatus('ready');
        observer.disconnect();
      }
    });
    observer.observe(form, {childList:true, subtree:true});
    script.onload = () => {
      // The provider fetches plan data after its loader returns.
      setStatus(current => {
        if (current === 'slow') return 'waitingForPlan';
        if (current === 'loading') return 'fetchingPlan';
        return current;
      });
    };
    script.onerror = () => {
      observer.disconnect();
      clearTimeout(timer);
      setStatus('failed');
    };
    form.appendChild(script);
    return () => {
      script.onload = null;
      script.onerror = null;
      form.removeEventListener('click', onBuy, true);
      stopWatching();
      observer.disconnect();
      clearTimeout(timer);
      form.replaceChildren();
    };
  }, [buttonId, attempt]);

  return <>
    <link rel="preload" as="script" href={widgetUrl}/>
    <form ref={checkout} className={s.paymentSlot} aria-label={plan + ' Razorpay checkout'}/>
    {status === 'loading' && <p role="status">Loading Razorpay…</p>}
    {status === 'fetchingPlan' && <p role="status">Loading the {plan} plan from Razorpay…</p>}
    {status === 'opening' && <p role="status">Opening Razorpay…</p>}
    {status === 'stalled' && <p role="alert">
      If checkout didn’t open, try again in a browser only if you haven’t authorised payment.
      If you’ve already approved a payment, contact support before trying again.
    </p>}
    {['failed', 'slow', 'waitingForPlan', 'stalled'].includes(status) && <div className={s.checkoutHelp}>
      {status === 'failed' && <p role="alert">Razorpay didn’t load.</p>}
      {status === 'slow' && <p role="status">The Razorpay script is still loading.</p>}
      {status === 'waitingForPlan' && <p role="status">Razorpay loaded, but the {plan} button hasn’t appeared yet.</p>}
      <p>Try switching between mobile data and Wi-Fi. You can also copy this {plan} link to try another browser.</p>
      <button type="button" onClick={copyPlan}>{copied ? 'Plan link copied' : 'Copy plan link'}</button>
      {copyFailed && <p role="status">Copy the address from your browser’s address bar.</p>}
      {status !== 'stalled' && <button type="button" onClick={() => {
        setCopied(false);
        setCopyFailed(false);
        setAttempt(previous => previous + 1);
      }}>Retry checkout</button>}
    </div>}
  </>;
}
