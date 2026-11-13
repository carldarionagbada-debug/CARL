'use client';

import React, {useMemo, useState} from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {formatFiat, formatPercent} from '@/lib/crypto-data';
import {QuickActionType} from '@/lib/types';
import {SparklineChart} from './sparkline-chart';
import {TokenIcon} from './token-icon';

interface ExploreViewProps {
  onSelectToken: (tokenId: string) => void;
  onOpenModal: (modal: QuickActionType) => void;
}

type CatalogFilter = 'all' | 'added' | 'favorites';
type CatalogSort = 'marketCap' | 'gainers' | 'losers' | 'price';

export function ExploreView({onSelectToken, onOpenModal}: ExploreViewProps) {
  const {
    tokens,
    preferences,
    isTokenInWallet,
    isFavorite,
    addTokenToWallet,
    removeTokenFromWallet,
    toggleFavorite,
  } = useWallet();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CatalogFilter>('all');
  const [sortBy, setSortBy] = useState<CatalogSort>('marketCap');

  const filteredTokens = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tokens.filter((t) => {
      if (filter === 'added' && !isTokenInWallet(t.id)) return false;
      if (filter === 'favorites' && !isFavorite(t.id)) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.symbol.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'gainers') {
      return [...list].sort((a, b) => b.change24h - a.change24h);
    }
    if (sortBy === 'losers') {
      return [...list].sort((a, b) => a.change24h - b.change24h);
    }
    if (sortBy === 'price') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => b.marketCap - a.marketCap);
  }, [tokens, search, filter, sortBy, isTokenInWallet, isFavorite]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111111] dark:text-[#F4F4F5] tracking-tight">
            Markets & Assets
          </h1>
          <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
            Select cryptocurrencies to display in your wallet or import a new token.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenModal('custom-token')}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Import Token
        </button>
      </div>

      {/* Search, Filter Tabs, Sort */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 md:max-w-md">
          <Search className="w-4 h-4 text-[#71717A] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tokens by name, symbol, or category..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="grid grid-cols-3 sm:flex items-center gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A]">
            {([
              {id: 'all', label: `All (${tokens.length})`},
              {
                id: 'added',
                label: `Added (${tokens.filter((t) => isTokenInWallet(t.id)).length})`,
              },
              {
                id: 'favorites',
                label: `Favorites (${tokens.filter((t) => isFavorite(t.id)).length})`,
              },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-2 sm:px-3 py-1.5 rounded-md text-xs font-medium text-center transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CatalogSort)}
            aria-label="Sort catalog"
            className="w-full sm:w-auto px-3 py-2 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
          >
            <option value="marketCap">Market Cap</option>
            <option value="gainers">Top Gainers (24h)</option>
            <option value="losers">Top Losers (24h)</option>
            <option value="price">Highest Price</option>
          </select>
        </div>
      </div>

      {/* Catalog List */}
      {filteredTokens.length === 0 ? (
        <div className="py-14 px-6 text-center rounded-xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113]">
          <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5]">
            No tokens match your filter
          </p>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-1">
            Clear your search query or import a token manually.
          </p>
          <button
            type="button"
            onClick={() => onOpenModal('custom-token')}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B]"
          >
            <Plus className="w-3.5 h-3.5" />
            Import Token
          </button>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-hidden">
          <div className="hidden md:grid grid-cols-[minmax(200px,1.5fr)_1fr_1fr_110px_1fr_150px] items-center gap-4 px-5 py-3 border-b border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
            <span>Market</span>
            <span className="text-right">Last Price</span>
            <span className="text-right">24h Change</span>
            <span className="text-right">7d Trend</span>
            <span className="text-right">Market Cap</span>
            <span className="text-right">Wallet</span>
          </div>

          <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
            {filteredTokens.map((token) => {
              const added = isTokenInWallet(token.id);
              const fav = isFavorite(token.id);
              const pos = token.change24h >= 0;

              return (
                <div
                  key={token.id}
                  onClick={() => onSelectToken(token.id)}
                  className="flex md:grid md:grid-cols-[minmax(200px,1.5fr)_1fr_1fr_110px_1fr_150px] items-center justify-between gap-3 md:gap-4 px-4 md:px-5 py-3.5 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1 overflow-hidden">
                    <TokenIcon token={token} size="md" />
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <p className="text-sm font-semibold text-[#111111] dark:text-[#F4F4F5] truncate">
                        {token.symbol}
                        <span className="text-xs font-normal text-[#71717A] dark:text-[#A1A1AA]">
                          /USDT
                        </span>
                      </p>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">
                        {token.name} · {token.category}
                      </p>
                      <div className="mt-1 flex md:hidden items-center gap-2 font-mono tabular-nums text-xs overflow-hidden">
                        <span className="font-medium text-[#111111] dark:text-[#F4F4F5] truncate">
                          {formatFiat(token.price, preferences.currency)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 shrink-0 ${
                            pos
                              ? 'text-[#111111] dark:text-[#F4F4F5]'
                              : 'text-[#71717A] dark:text-[#A1A1AA]'
                          }`}
                        >
                          {pos ? (
                            <ArrowUpRight className="w-3 h-3" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3" />
                          )}
                          {formatPercent(token.change24h)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="hidden md:block text-right font-mono tabular-nums text-sm text-[#111111] dark:text-[#F4F4F5]">
                    {formatFiat(token.price, preferences.currency)}
                  </div>

                  <div className="hidden md:flex items-center justify-end font-mono tabular-nums text-xs font-medium">
                    <span
                      className={`inline-flex items-center gap-0.5 ${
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
                      {formatPercent(token.change24h)}
                    </span>
                  </div>

                  <div className="hidden md:flex justify-end">
                    <SparklineChart data={token.sparkline} positive={pos} />
                  </div>

                  <div className="hidden md:block text-right font-mono tabular-nums text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    {formatFiat(token.marketCap, preferences.currency, {
                      compact: true,
                    })}
                  </div>

                  <div
                    className="flex items-center justify-end gap-1.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFavorite(token.id)}
                      aria-label={
                        fav
                          ? `Remove ${token.symbol} from favorites`
                          : `Add ${token.symbol} to favorites`
                      }
                      className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center p-2 rounded-lg transition-colors ${
                        fav
                          ? 'text-[#111111] dark:text-white bg-[#E4E4E7] dark:bg-[#27272A]'
                          : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#E4E4E7]/60 dark:hover:bg-[#27272A]'
                      }`}
                    >
                      <Star
                        className="w-4 h-4"
                        fill={fav ? 'currentColor' : 'none'}
                      />
                    </button>

                    {added ? (
                      <button
                        type="button"
                        onClick={() => removeTokenFromWallet(token.id)}
                        className="group/btn min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:bg-[#E4E4E7] dark:hover:bg-[#3F3F46] transition-colors whitespace-nowrap shrink-0"
                      >
                        <Check className="w-3.5 h-3.5 group-hover/btn:hidden" />
                        <Trash2 className="w-3.5 h-3.5 hidden group-hover/btn:block" />
                        <span className="group-hover/btn:hidden">Added</span>
                        <span className="hidden group-hover/btn:inline">Remove</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addTokenToWallet(token.id)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
