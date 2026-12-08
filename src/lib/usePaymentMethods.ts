import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { useI18n } from './i18n';
import { methodLabel, paymentMethods } from './methods';
import type { PaymentMethod, PaymentMethodOption } from './types';

/* The method list is the same for every visitor, so it is fetched once and
   shared. If the call fails the app still renders the five known codes with
   translated names, just without the API's payment instructions. */
let cached: PaymentMethodOption[] | null = null;
let inflight: Promise<PaymentMethodOption[]> | null = null;

function fallbackNames(name: (code: PaymentMethod) => string): PaymentMethodOption[] {
  return paymentMethods.map((code) => ({
    code,
    name: { en: name(code), ar: name(code) },
    instructions: { en: '', ar: '' },
  }));
}

export function usePaymentMethods() {
  const { lang, t } = useI18n();
  const [options, setOptions] = useState<PaymentMethodOption[]>(cached ?? []);

  useEffect(() => {
    if (cached) return;
    let alive = true;
    inflight = inflight ?? api.paymentMethods().catch(() => [] as PaymentMethodOption[]);
    void inflight.then((list) => {
      cached = list;
      if (alive) setOptions(list);
    });
    return () => {
      alive = false;
    };
  }, []);

  return useMemo(() => {
    const list = options.length > 0 ? options : fallbackNames((code) => t(methodLabel[code]));
    const name = (code: PaymentMethod): string => {
      const hit = list.find((option) => option.code === code);
      if (!hit) return t(methodLabel[code]);
      return lang === 'ar' ? hit.name.ar || hit.name.en : hit.name.en || hit.name.ar;
    };
    const instructions = (code: PaymentMethod): string => {
      const hit = list.find((option) => option.code === code);
      if (!hit) return '';
      return lang === 'ar' ? hit.instructions.ar || hit.instructions.en : hit.instructions.en;
    };
    return { options: list, name, instructions };
  }, [options, lang, t]);
}
