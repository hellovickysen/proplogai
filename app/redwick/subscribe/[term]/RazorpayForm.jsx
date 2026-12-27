'use client';

import { useEffect, useRef, useState } from 'react';

export default function RazorpayForm({buttonId, plan}) {
  const checkout = useRef(null);
  const [status,setStatus] = useState('loading');

  useEffect(() => {
    const form = checkout.current;
    const script = document.createElement('script');
    script.src = 'https://cdn.razorpay.com/static/widget/subscription-button.js';
    script.setAttribute('data-subscription_button_id', buttonId);
    script.setAttribute('data-button_theme', 'brand-color');
    script.async = true;
    const timer = setTimeout(() => setStatus('failed'), 18000);
    const observer = new MutationObserver(() => {
      if (form.querySelector('button, input[type="submit"]')) {
        clearTimeout(timer);
        setStatus('ready');
        observer.disconnect();
      }
    });
    observer.observe(form, {childList:true, subtree:true});
    script.onerror = () => {
      clearTimeout(timer);
      setStatus('failed');
    };
    form.appendChild(script);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      form.replaceChildren();
    };
  }, [buttonId]);

  return <>
    <form ref={checkout} aria-label={plan + ' Razorpay checkout'}/>
    {status === 'loading' && <p role="status">Loading Razorpay…</p>}
    {status === 'failed' && <p role="alert">Razorpay didn’t load. <button type="button" onClick={() => window.location.reload()}>Retry checkout</button></p>}
  </>;
}
