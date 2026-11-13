'use client';

import React, {useMemo, useState} from 'react';
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  CreditCard,
  Eye,
  EyeOff,
  LayoutGrid,
  List,
  Plus,
  Search,
  Send,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {formatFiat, formatPercent} from '@/lib/crypto-data';
import {QuickActionType} from '@/lib/types';
import {AnimatedBalance} from './animated-balance';
import {AssetListTable} from './asset-list-table';
import {PhilippineCardsSection} from './philippine-cards-section';

interface MyAssetsViewProps {
  onSelectToken: (tokenId: string) => void;
  onEditBalance: (tokenId: string) => void;
  onOpenModal: (modal: QuickActionType) => void;
}

type SortKey = 'default' | 'value' | 'change' | 'price' | 'name';

const MONO_SEGMENT_TONES = [
  '#FFFFFF',
  '#D4D4D8',
  '#A1A1AA',
  '#71717A',
  '#52525B',
  '#3F3F46',
];

const LIGHT_SEGMENT_TONES = [
  '#111111',
  '#3F3F46',
  '#52525B',
  '#71717A',
  '#A1A1AA',
  '#D4D4D8',
];

export function MyAssetsView({
  onSelectToken,
  onEditBalance,
  onOpenModal,
}: MyAssetsViewProps) {
  const {
    tokens,
    holdings,
    preferences,
    totalPortfolioUsd,
    portfolioChange24hPct,
    portfolioChange24hUsd,
    updatePreferences,
  } = useWallet();

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('default');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    const mapped = holdings
      .map((holding, index) => {
        const token = tokens.find((t) => t.id === holding.tokenId);
        if (!token) return null;
        return {token, holding, index};
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .filter(({token}) => {
        if (!q) return true;
        return (
          token.name.toLowerCase().includes(q) ||
          token.symbol.toLowerCase().includes(q)
        );
      });

    if (sortBy === 'value') {
      return [...mapped].sort(
        (a, b) =>
          b.holding.quantity * b.token.price - a.holding.quantity * a.token.price
      );
    }
    if (sortBy === 'change') {
      return [...mapped].sort((a, b) => b.token.change24h - a.token.change24h);
    }
    if (sortBy === 'price') {
      return [...mapped].sort((a, b) => b.token.price - a.token.price);
    }
    if (sortBy === 'name') {
      return [...mapped].sort((a, b) =>
        a.token.name.localeCompare(b.token.name)
      );
    }
    return mapped;
  }, [holdings, tokens, search, sortBy]);

  const topSegments = useMemo(() => {
    if (totalPortfolioUsd <= 0) return [];
    const tones =
      preferences.theme === 'dark' ? MONO_SEGMENT_TONES : LIGHT_SEGMENT_TONES;
    const funded = holdings
      .map((h) => {
        const t = tokens.find((tok) => tok.id === h.tokenId);
        if (!t) return null;
        const val = h.quantity * t.price;
        if (val <= 0) return null;
        return {
          id: t.id,
          symbol: t.symbol,
          pct: (val / totalPortfolioUsd) * 100,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => b.pct - a.pct);
    return funded.slice(0, 6).map((seg, i) => ({
      ...seg,
      color: tones[i % tones.length],
    }));
  }, [holdings, tokens, totalPortfolioUsd, preferences.theme]);

  const pos24h = portfolioChange24hPct >= 0;

  return (
    <div className="space-y-6">
      {/* Large Prominent Total Holding Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-8 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-black/[0.03] dark:bg-white/[0.04] blur-3xl"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 text-sm font-medium text-[#71717A] dark:text-[#A1A1AA]">
              <span>Total Holdings</span>
              <button
                type="button"
                onClick={() =>
                  updatePreferences({
                    hideAllBalances: !preferences.hideAllBalances,
                  })
                }
                aria-label={
                  preferences.hideAllBalances
                    ? 'Show total holdings'
                    : 'Hide total holdings'
                }
                className="p-1.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors"
              >
                {preferences.hideAllBalances ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('add-asset')}
                aria-label="Add asset"
                title="Add"
                className="p-1.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white hover:bg-[#111111] hover:text-white dark:hover:bg-white dark:hover:text-[#09090B] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>

              <div
                className="inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]"
                role="group"
                aria-label="Currency selector"
              >
                <button
                  type="button"
                  onClick={() => updatePreferences({currency: 'USD'})}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-colors ${
                    preferences.currency === 'USD'
                      ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                      : 'text-[#71717A] dark:text-[#A1A1AA]'
                  }`}
                >
                  USD — $
                </button>
                <button
                  type="button"
                  onClick={() => updatePreferences({currency: 'PHP'})}
                  className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold transition-colors ${
                    preferences.currency === 'PHP'
                      ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                      : 'text-[#71717A] dark:text-[#A1A1AA]'
                  }`}
                >
                  PHP — ₱
                </button>
              </div>
            </div>

            <div className="mt-2.5 text-3xl sm:text-5xl lg:text-6xl font-bold text-[#111111] dark:text-[#F4F4F5] tracking-tight leading-none break-all sm:break-normal">
              <AnimatedBalance
                usdValue={totalPortfolioUsd}
                currency={preferences.currency}
                hidden={preferences.hideAllBalances}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-mono tabular-nums">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold border ${
                  pos24h
                    ? 'bg-[#111111]/10 dark:bg-white/10 text-[#111111] dark:text-white border-[#111111]/15 dark:border-white/15'
                    : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border-[#E4E4E7] dark:border-[#27272A]'
                }`}
              >
                {pos24h ? (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                )}
                {formatPercent(portfolioChange24hPct)}
              </span>
              <span className="text-[#71717A] dark:text-[#A1A1AA] text-xs">
                24h PnL{' '}
                <span
                  className={
                    portfolioChange24hUsd >= 0
                      ? 'text-[#111111] dark:text-white font-medium'
                      : 'text-[#71717A] dark:text-[#A1A1AA] font-medium'
                  }
                >
                  {portfolioChange24hUsd >= 0 ? '+' : ''}
                  {formatFiat(portfolioChange24hUsd, preferences.currency, {
                    hide: preferences.hideAllBalances,
                  })}
                </span>
              </span>
              <span className="text-[#71717A] dark:text-[#A1A1AA] text-xs">
                · {holdings.length} {holdings.length === 1 ? 'Asset' : 'Assets'}
              </span>
            </div>

            {/* Segmented Portfolio Weight Strip */}
            {topSegments.length > 0 && (
              <div className="mt-5 max-w-xl">
                <div className="h-2 w-full rounded-full bg-[#E4E4E7] dark:bg-[#09090B] overflow-hidden flex gap-0.5">
                  {topSegments.map((seg) => (
                    <div
                      key={seg.id}
                      style={{
                        width: `${Math.max(2, seg.pct)}%`,
                        backgroundColor: seg.color,
                      }}
                      title={`${seg.symbol}: ${seg.pct.toFixed(1)}%`}
                    />
                  ))}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
                  {topSegments.map((seg) => (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => onSelectToken(seg.id)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors"
                    >
                      <span
                        className="w-2 h-2 rounded-full border border-black/15 dark:border-white/15"
                        style={{backgroundColor: seg.color}}
                      />
                      <span>{seg.symbol}</span>
                      <span className="font-semibold text-[#111111] dark:text-[#F4F4F5]">
                        {seg.pct.toFixed(1)}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenModal('receive')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              Deposit
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('send')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Withdraw
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('swap')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Convert
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('buy')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <CreditCard className="w-3.5 h-3.5" />
              Buy
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('add-asset')}
              aria-label="Add asset"
              title="Add Asset"
              className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 h-9 sm:w-9 rounded-lg bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors shrink-0 text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span className="sm:hidden">Add Asset</span>
            </button>
          </div>
        </div>
      </section>

      {/* Assets Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#71717A] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coins in wallet..."
              className="w-full pl-10 pr-4 py-2 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#71717A]"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort assets"
              className="flex-1 sm:flex-initial px-3 py-2 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#71717A]"
            >
              <option value="default">Default Order</option>
              <option value="value">Highest Value</option>
              <option value="change">24h Performance</option>
              <option value="price">Token Price</option>
              <option value="name">Name (A–Z)</option>
            </select>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] shrink-0">
              <button
                type="button"
                onClick={() => updatePreferences({layout: 'comfortable'})}
                aria-label="Comfortable layout"
                title="Comfortable layout"
                className={`p-1.5 rounded-md transition-colors ${
                  preferences.layout === 'comfortable'
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({layout: 'compact'})}
                aria-label="Compact layout"
                title="Compact layout"
                className={`p-1.5 rounded-md transition-colors ${
                  preferences.layout === 'compact'
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onOpenModal('custom-token')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Import Token
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('add-asset')}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Asset
          </button>
        </div>
      </div>

      <AssetListTable
        items={items}
        onSelectToken={onSelectToken}
        onEditBalance={onEditBalance}
        onOpenAddAsset={() => onOpenModal('add-asset')}
        showReorderControls={sortBy === 'default'}
      />

      <PhilippineCardsSection onOpenModal={onOpenModal} />
    </div>
  );
}
