import { paymentPage } from '../../lib/redwick/automation.mjs';
import { trial } from '../../lib/redwick/trial.mjs';

const buttonIds = {
  month: 'pl_UH6TIH8fuqEbqh',
  year: 'pl_UH6cIP3RA96bDA',
};

export const subscriptions = {
  monthly: {term:'month', price:'₹2,999', cycles:60, buttonId:buttonIds.month},
  yearly: {term:'year', price:'₹29,990', cycles:5, buttonId:buttonIds.year},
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
