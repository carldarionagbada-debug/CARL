'use client';

import React, {useState} from 'react';
import {CryptoToken} from '@/lib/types';

interface TokenIconProps {
  token: Pick<CryptoToken, 'name' | 'symbol' | 'color' | 'accentColor' | 'glyph' | 'logoUrl'>;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<TokenIconProps['size']>, string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-xl',
};

export function TokenIcon({token, size = 'md', className = ''}: TokenIconProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (token.logoUrl && !imgFailed) {
    return (
      <div
        className={`relative shrink-0 rounded-full overflow-hidden border border-black/10 dark:border-white/10 bg-zinc-900 ${SIZE_CLASSES[size]} ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={token.logoUrl}
          alt={`${token.name} (${token.symbol}) logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`${token.name} emblem`}
      className={`relative shrink-0 rounded-full flex items-center justify-center font-display font-bold select-none shadow-xs ${SIZE_CLASSES[size]} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${token.color}28 0%, ${token.accentColor}14 100%)`,
        border: `1px solid ${token.color}48`,
        color: token.color,
      }}
    >
      <span className="leading-none tracking-tight">{token.glyph || token.symbol.slice(0, 2)}</span>
    </div>
  );
}
