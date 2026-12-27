'use client';

import { useRef } from 'react';
import s from './redwick.module.css';

const buttonIds = {
  month: 'pl_UH6TIH8fuqEbqh',
  year: 'pl_UH6cIP3RA96bDA',
};

export default function BuyPlan({term, price}) {
  const cycles = term === 'month' ? 60 : 5;
  const label = term === 'month' ? 'monthly' : 'yearly';
  const checkout = useRef(null);
  const buttonId = buttonIds[term];

  function review() {
    const form = checkout.current;
    if (!form || form.childElementCount) return;
    form.replaceChildren();
    const script = document.createElement('script');
    script.src = 'https://cdn.razorpay.com/static/widget/subscription-button.js';
    script.setAttribute('data-subscription_button_id', buttonId);
    script.setAttribute('data-button_theme', 'brand-color');
    script.async = true;
    script.onerror = () => {
      form.replaceChildren('Razorpay could not load. Check your connection and reopen this plan.');
    };
    form.appendChild(script);
  }

  return <>
    <p className={s.renew}>Renews automatically at {price} per {term} for up to {cycles} payments unless cancelled sooner.</p>
    <details className={s.checkoutReview} onToggle={event => {
      if (event.currentTarget.open) review();
    }}>
      <summary className={s.access}>Buy {label} · {price}</summary>
      <p>Includes applicable taxes. No trial required.</p>
      <form ref={checkout} aria-label={label + ' Razorpay checkout'}/>
    </details>
  </>;
}
