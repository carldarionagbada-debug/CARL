'use client';

import React, {useMemo} from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Compass,
  Plus,
  Star,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {formatFiat, formatPercent} from '@/lib/crypto-data';
import {NavSection} from '@/lib/types';
import {SparklineChart} from './sparkline-chart';
import {TokenIcon} from './token-icon';

interface WatchlistViewProps {
  onSelectToken: (tokenId: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function WatchlistView({
  onSelectToken,
  onNavigate,
}: WatchlistViewProps) {
  const {
    tokens,
    favorites,
    preferences,
    isTokenInWallet,
    addTokenToWallet,
    toggleFavorite,
  } = useWallet();

  const watchedTokens = useMemo(
    () => tokens.filter((t) => favorites.includes(t.id)),
    [tokens, favorites]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111111] dark:text-[#F4F4F5] tracking-tight">
            Watchlist
          </h1>
          <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
            Track favorite markets without cluttering your active wallet balances.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors whitespace-nowrap shrink-0"
        >
          <Compass className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
          Browse Markets
        </button>
      </div>

      {watchedTokens.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113]">
          <div className="w-11 h-11 mx-auto rounded-full bg-[#F4F4F5] dark:bg-[#27272A] text-[#111111] dark:text-white flex items-center justify-center mb-3">
            <Star className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-semibold text-[#111111] dark:text-[#F4F4F5]">
            Your watchlist is empty
          </h2>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] max-w-sm mx-auto mt-1">
            Star any token in Explore or Token Details to track its price movement here.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B]"
          >
            Explore Markets
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {watchedTokens.map((token) => {
            const pos = token.change24h >= 0;
            const added = isTokenInWallet(token.id);
            return (
              <div
                key={token.id}
                onClick={() => onSelectToken(token.id)}
                className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-5 hover:border-[#111111]/40 dark:hover:border-white/40 transition-colors cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <TokenIcon token={token} size="md" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#111111] dark:text-[#F4F4F5] truncate">
                        {token.symbol}/USDT
                      </h3>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">
                        {token.name} · {token.category}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(token.id);
                    }}
                    aria-label={`Remove ${token.symbol} from watchlist`}
                    className="p-1.5 rounded-lg text-[#111111] dark:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
                  >
                    <Star className="w-4 h-4" fill="currentColor" />
                  </button>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="text-xl font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5]">
                      {formatFiat(token.price, preferences.currency)}
                    </div>
                    <div
                      className={`mt-0.5 inline-flex items-center gap-0.5 text-xs font-mono tabular-nums font-medium ${
                        pos
                          ? 'text-[#111111] dark:text-[#F4F4F5]'
                          : 'text-[#71717A] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {pos ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {formatPercent(token.change24h)} (24h)
                    </div>
                  </div>

                  <SparklineChart data={token.sparkline} positive={pos} height={36} />
                </div>

                <div
                  className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-xs text-[#71717A] dark:text-[#A1A1AA] font-mono tabular-nums">
                    MCap{' '}
                    {formatFiat(token.marketCap, preferences.currency, {
                      compact: true,
                    })}
                  </span>

                  {added ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#111111] dark:text-[#F4F4F5]">
                      <Check className="w-3.5 h-3.5" />
                      In Wallet
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addTokenToWallet(token.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add to Wallet
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
