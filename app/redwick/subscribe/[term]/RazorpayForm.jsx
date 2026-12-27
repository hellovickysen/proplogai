'use client';

import { useEffect, useRef, useState } from 'react';

export default function RazorpayForm({buttonId, plan}) {
  const checkout = useRef(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    const form = checkout.current;
    const script = document.createElement('script');
    script.src = 'https://cdn.razorpay.com/static/widget/subscription-button.js';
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
      observer.disconnect();
      setStatus('failed');
    }, 18000);
    const observer = new MutationObserver(() => {
      if (form.querySelector('button, input[type="submit"]')) {
        clearTimeout(timer);
        setStatus('ready');
        observer.disconnect();
      }
    });
    observer.observe(form, {childList:true, subtree:true});
    script.onerror = () => {
      observer.disconnect();
      clearTimeout(timer);
      setStatus('failed');
    };
    form.appendChild(script);
    return () => {
      form.removeEventListener('click', onBuy, true);
      stopWatching();
      observer.disconnect();
      clearTimeout(timer);
      form.replaceChildren();
    };
  }, [buttonId]);

  return <>
    <form ref={checkout} aria-label={plan + ' Razorpay checkout'}/>
    {status === 'loading' && <p role="status">Loading Razorpay…</p>}
    {status === 'opening' && <p role="status">Opening Razorpay…</p>}
    {status === 'stalled' && <p role="alert">
      If checkout didn’t appear, check whether your browser blocked the Razorpay form.
      Only <button type="button" onClick={() => window.location.reload()}>reload checkout</button> if you haven’t authorised payment.
      If you already approved a payment, contact support before trying again.
    </p>}
    {status === 'failed' && <p role="alert">Razorpay didn’t load. <button type="button" onClick={() => window.location.reload()}>Retry checkout</button></p>}
  </>;
}
