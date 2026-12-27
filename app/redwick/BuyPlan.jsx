import { subscriptions } from './subscriptions.mjs';
import s from './redwick.module.css';

export default function BuyPlan({plan}) {
  const {term, price, cycles} = subscriptions[plan];
  return <>
    <p className={s.renew}>Renews automatically at {price} per {term} for up to {cycles} payments unless cancelled sooner.</p>
    <a href={'/redwick/subscribe/' + plan} className={s.access}>
      Buy {plan} · {price}
    </a>
  </>;
}
