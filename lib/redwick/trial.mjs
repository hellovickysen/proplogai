// A one-time Razorpay Standard Payment Link. Access starts on TradingView activation.
export const trial = Object.freeze({
  name: 'RedWick Gold Pulse Indicator',
  currency: 'INR',
  price: 99,
  days: 10,
});

export const trialPrice = '₹' + trial.price;
export const trialLabel = trial.days + '-day trial';
export const paymentDescription = trial.name + ' — ' + trialLabel;
