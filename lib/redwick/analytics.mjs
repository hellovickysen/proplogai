import { campaignIdentifier } from './attribution.mjs';

export const analyticsKey = 'redwick-analytics-v1';
export const analyticsChange = 'redwick-analytics-change';
export const measurementId = 'G-YZ98DSPGJ8';
let sessionPreference = null;

export function isRedwickPath(pathname) {
  return pathname === '/redwick' || pathname?.startsWith('/redwick/');
}

export function analyticsPreference() {
  if (sessionPreference !== null) return sessionPreference;
  try {
    const value = window.localStorage.getItem(analyticsKey);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch {
    return null;
  }
}

export function setAnalyticsPreference(value) {
  if (value !== 'granted' && value !== 'denied') return false;
  let persisted = true;
  try {
    window.localStorage.setItem(analyticsKey,value);
  } catch {
    if (value === 'granted') return null;
    persisted = false;
  }
  sessionPreference = value;
  if (value === 'granted' && document.getElementById('redwick-ga4')) {
    window['ga-disable-'+measurementId] = false;
    window.gtag?.('consent','update',{analytics_storage:'granted'});
  }
  if (value === 'denied') {
    window['ga-disable-'+measurementId] = true;
    window.gtag?.('consent','update',{analytics_storage:'denied'});
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (name === '_ga' || name.startsWith('_ga_')) {
        document.cookie = name+'=; Max-Age=0; Path=/';
        document.cookie = name+'=; Max-Age=0; Path=/; Domain=.proplogai.com';
      }
    }
  }
  window.dispatchEvent(new Event(analyticsChange));
  return {persisted};
}

export function analyticsPageContext(href,referrer) {
  const url = new URL(href);
  const safe = new URL(url.pathname,url.origin);
  for (const key of ['utm_source','utm_medium','utm_campaign']) {
    const value = campaignIdentifier(url.searchParams.get(key));
    if (value) safe.searchParams.set(key,value);
  }
  let origin = '';
  try { origin = new URL(referrer).origin; } catch { /* No referrer. */ }
  return {page_location:safe.href,page_referrer:origin};
}

export function startRedwickAnalytics() {
  if (analyticsPreference() !== 'granted' ||
      !['proplogai.com','www.proplogai.com'].includes(window.location.hostname)) return false;
  window['ga-disable-'+measurementId] = false;
  if (document.getElementById('redwick-ga4')) return true;

  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('consent','default',{
    analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'
  });
  window.gtag('js',new Date());
  window.gtag('config',measurementId,{
    allow_google_signals:false,allow_ad_personalization_signals:false,
    cookie_expires:15552000,cookie_update:false,
    ...analyticsPageContext(window.location.href,document.referrer)
  });
  const script = document.createElement('script');
  script.id = 'redwick-ga4';
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id='+measurementId;
  document.head.appendChild(script);
  return true;
}

export function sendRedwickEvent(event,properties) {
  if (!startRedwickAnalytics()) return false;
  window.gtag('event',event,{...properties,...analyticsPageContext(window.location.href,document.referrer)});
  return true;
}
