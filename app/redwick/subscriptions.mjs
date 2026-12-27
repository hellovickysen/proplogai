import { paymentPage } from '../../lib/redwick/automation.mjs';
import { trial } from '../../lib/redwick/trial.mjs';

export const subscriptions = {
  monthly: {term:'month', price:'₹2,999', cycles:60, amount:299900, planId:'plan_UH6DfKYsnpfSt2'},
  yearly: {term:'year', price:'₹29,990', cycles:5, amount:2999000, planId:'plan_UH6GvzqdZQPnVe'},
};

export function trialCheckout() {
  const preview = process.env.VERCEL_ENV === 'preview';
  const ready = process.env.REDWICK_SALES_OPEN === 'true'
    && process.env.REDWICK_INDICATOR_READY === 'true'
    && Number(process.env.REDWICK_EARLY_PRICE_INR) === trial.price;
  const url = preview ? 'https://rzp.io/rzp/hDSKVhbT'
    : ready && paymentPage(process.env.REDWICK_TRIAL_INR_URL);
  return url || null;
}
