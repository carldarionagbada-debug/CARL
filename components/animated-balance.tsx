'use client';

import React, {useEffect, useRef, useState} from 'react';
import {CURRENCY_RATES, formatFiat} from '@/lib/crypto-data';
import {CurrencyCode} from '@/lib/types';

interface AnimatedBalanceProps {
  usdValue: number;
  currency: CurrencyCode;
  hidden?: boolean;
  className?: string;
}

export function AnimatedBalance({
  usdValue,
  currency,
  hidden = false,
  className = '',
}: AnimatedBalanceProps) {
  const [displayUsd, setDisplayUsd] = useState(usdValue);
  const prevRef = useRef(usdValue);

  useEffect(() => {
    const start = prevRef.current;
    const end = usdValue;
    if (Math.abs(end - start) < 0.001) {
      setDisplayUsd(end);
      prevRef.current = end;
      return;
    }

    const duration = 380;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayUsd(start + (end - start) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [usdValue]);

  if (hidden) {
    return (
      <span className={`font-mono tabular-nums tracking-tight ${className}`}>
        {CURRENCY_RATES[currency].symbol}••••••••
      </span>
    );
  }

  return (
    <span className={`font-mono tabular-nums tracking-tight ${className}`}>
      {formatFiat(displayUsd, currency)}
    </span>
  );
}
