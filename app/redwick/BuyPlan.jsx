'use client';

import { useRef } from 'react';
import s from './redwick.module.css';

const buttonIds = {
  month: 'pl_UH6TIH8fuqEbqh',
  year: 'pl_UH6cIP3RA96bDA',
};

export default function BuyPlan({term, price}) {
  const dialog = useRef(null);
  const cycles = term === 'month' ? 60 : 5;
  const label = term === 'month' ? 'monthly' : 'yearly';
  const checkout = useRef(null);
  const buttonId = buttonIds[term];

  function review() {
    dialog.current.showModal();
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
    <button type="button" className={s.access} onClick={review}>
      Buy {label} · {price}
    </button>
    <dialog className={s.review} ref={dialog} aria-label={label + ' subscription'}>
      <h3>Gold Pulse · {label} subscription</h3>
      <strong>{price}</strong> / {term}
      <p>Includes applicable taxes. Renews every {term} for up to {cycles} payments unless cancelled sooner. No trial required.</p>
      <form ref={checkout} aria-label={label + ' Razorpay checkout'}/>
      <button type="button" className={s.access} onClick={() => dialog.current.close()}>Back to plans</button>
    </dialog>
  </>;
}
