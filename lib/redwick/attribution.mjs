// Only short campaign identifiers travel to analytics or the waitlist database.
export function campaignIdentifier(value) {
  if (typeof value !== 'string') return '';
  const identifier = value.trim().toLowerCase().replace(/\s+/g, '-');
  return /^[a-z0-9][a-z0-9_.-]{0,63}$/.test(identifier) ? identifier : '';
}

export function normalizeAttribution(value) {
  return {
    source: campaignIdentifier(value?.source) || 'direct',
    medium: campaignIdentifier(value?.medium) || 'none',
    campaign: campaignIdentifier(value?.campaign) || ''
  };
}

export function attributionFromLocation(search, referrer) {
  const parameters = new URLSearchParams(search);
  const source = campaignIdentifier(parameters.get('utm_source'));
  let referral = 'direct';
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, '');
    if (host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com')) referral = 'youtube';
    else if (host === 't.me' || host === 'telegram.me') referral = 'telegram';
    else if (host === 'instagram.com' || host.endsWith('.instagram.com')) referral = 'instagram';
    else if (host === 'facebook.com' || host.endsWith('.facebook.com') || host === 'fb.com') referral = 'facebook';
    else if (host === 'whatsapp.com' || host.endsWith('.whatsapp.com')) referral = 'whatsapp';
    else if (host === 'x.com' || host === 't.co' || host === 'twitter.com') referral = 'x';
    else if (host === 'proplogai.com' || host.endsWith('.proplogai.com')) referral = 'proplogai';
    else if (host) referral = 'referral';
  } catch { /* Direct visit or unavailable referrer. */ }
  return normalizeAttribution({
    source: source || referral,
    medium: campaignIdentifier(parameters.get('utm_medium')) || (referral === 'direct' ? 'none' : 'referral'),
    campaign: parameters.get('utm_campaign')
  });
}
