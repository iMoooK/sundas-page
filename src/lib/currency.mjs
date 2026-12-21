import { CNY_PER_USD_CREDIT } from './pricing.mjs';

export const EXCHANGE_RATE = CNY_PER_USD_CREDIT;

// Currency is a site boundary. Source catalogs, rules and arithmetic stay in CNY.
export function siteCurrency(site) {
  return site?.domain === 'lonemade.cn' ? 'CNY' : 'USD';
}

export function amountFromCny(cny, currency) {
  if (currency !== 'CNY' && currency !== 'USD') throw Error('Unsupported display currency');
  return currency === 'USD' ? cny / EXCHANGE_RATE : cny;
}

export function cnyFromAmount(amount, currency) {
  if (currency !== 'CNY' && currency !== 'USD') throw Error('Unsupported display currency');
  return currency === 'USD' ? amount * EXCHANGE_RATE : amount;
}

export function formatCny(cny, locale, currency, maximumFractionDigits = 6) {
  const digits = Math.max(2, Math.min(6, maximumFractionDigits));
  return new Intl.NumberFormat(locale, {
    style: 'currency', currency,
    currencyDisplay: 'code',
    minimumFractionDigits: 2,
    maximumFractionDigits: digits,
  }).format(amountFromCny(cny, currency));
}

// Keep editable defaults and placeholders compact without constraining what a
// user may type. Rate data kept for calculations uses the unrounded value.
export function formatInputAmount(value, maximumFractionDigits = 6) {
  if (!Number.isFinite(value)) return '';
  const digits = Math.max(0, Math.min(8, Math.trunc(maximumFractionDigits)));
  return value.toFixed(digits).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}

export function currencyName(currency, locale = 'en') {
  return new Intl.DisplayNames([locale], { type: 'currency' }).of(currency);
}
