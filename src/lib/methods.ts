import type { TranslationKey } from './i18n';
import type { PaymentMethod } from './types';

/** The offline payment methods, in the order they are offered. */
export const paymentMethods: PaymentMethod[] = [
  'vodafone_cash',
  'instapay',
  'bank_transfer',
  'cash',
  'other',
];

export const methodLabel: Record<PaymentMethod, TranslationKey> = {
  vodafone_cash: 'buy.method.vodafone',
  instapay: 'buy.method.instapay',
  bank_transfer: 'buy.method.bank',
  cash: 'buy.method.cash',
  other: 'buy.method.other',
};

export const methodHint: Record<PaymentMethod, TranslationKey> = {
  vodafone_cash: 'buy.method.vodafoneHint',
  instapay: 'buy.method.instapayHint',
  bank_transfer: 'buy.method.bankHint',
  cash: 'buy.method.cashHint',
  other: 'buy.method.otherHint',
};
