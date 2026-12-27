import { notFound } from 'next/navigation';
import { subscriptions, trialCheckout } from '../../subscriptions.mjs';
import RazorpayForm from './RazorpayForm';
import s from '../../redwick.module.css';

export const metadata = {title:'Gold Pulse subscription | RedWick', robots:{index:false,follow:false}};

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(subscriptions).map(term => ({term}));
}

export default function Subscribe({params}) {
  const plan = params.term;
  if (!trialCheckout() || !Object.hasOwn(subscriptions, plan)) notFound();
  const {term, price, cycles} = subscriptions[plan];
  return <main className={s.page}>
    <section className={s.checkoutReview}>
      <a href="/redwick#pricing">← Back to plans</a>
      <h1>Gold Pulse · {plan} subscription</h1>
      <p>{price} per {term}, including applicable taxes. Renews automatically for up to {cycles} payments unless cancelled sooner.</p>
      <p>Enter your exact TradingView username for access. You’ll review the subscription on Razorpay before authorising payment.</p>
      <RazorpayForm plan={plan}/>
      <p>Need help? <a href="mailto:support@proplogai.com">support@proplogai.com</a></p>
    </section>
  </main>;
}
