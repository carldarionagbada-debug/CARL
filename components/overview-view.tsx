'use client';

import React, {useMemo, useState} from 'react';
import {motion} from 'motion/react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownLeft,
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  CreditCard,
  Eye,
  EyeOff,
  Plus,
  Send,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {
  CURRENCY_RATES,
  formatFiat,
  formatPercent,
  getPortfolioHistoricalSeries,
} from '@/lib/crypto-data';
import {NavSection, QuickActionType, Timeframe} from '@/lib/types';
import {AnimatedBalance} from './animated-balance';
import {AssetListTable} from './asset-list-table';
import {PhilippineCardsSection} from './philippine-cards-section';
import {TokenIcon} from './token-icon';
import {TransactionHistoryFeed} from './transaction-history-feed';

interface OverviewViewProps {
  onSelectToken: (tokenId: string) => void;
  onOpenModal: (modal: QuickActionType, tokenId?: string) => void;
  onEditBalance: (tokenId: string) => void;
  onNavigate: (section: NavSection) => void;
}

const TIMEFRAMES: Timeframe[] = ['1H', '24H', '7D', '1M', '1Y', 'ALL'];

export function OverviewView({
  onSelectToken,
  onOpenModal,
  onEditBalance,
  onNavigate,
}: OverviewViewProps) {
  const {
    tokens,
    holdings,
    preferences,
    totalPortfolioUsd,
    portfolioChange24hPct,
    portfolioChange24hUsd,
    updatePreferences,
  } = useWallet();

  const [timeframe, setTimeframe] = useState<Timeframe>('1M');

  const ownedItems = useMemo(() => {
    return holdings
      .map((holding, index) => {
        const token = tokens.find((t) => t.id === holding.tokenId);
        if (!token) return null;
        return {token, holding, index};
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [holdings, tokens]);

  const tickerTokens = useMemo(() => {
    const preferredOrder = [
      'ethereum',
      'solana',
      'bnb',
      'hyperliquid',
      'xrp',
      'zcash',
      'dogecoin',
      'tron',
      'sui',
      'avalanche',
    ];
    const picked = preferredOrder
      .map((id) => tokens.find((t) => t.id === id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));
    return picked.length > 0 ? picked : tokens.slice(0, 8);
  }, [tokens]);

  const portfolioSeries = useMemo(() => {
    const raw = getPortfolioHistoricalSeries(tokens, holdings, timeframe);
    const rate = CURRENCY_RATES[preferences.currency].rate;
    return raw.map((pt) => ({
      time: pt.time,
      value: Number((pt.value * rate).toFixed(2)),
      usdValue: pt.value,
    }));
  }, [tokens, holdings, timeframe, preferences.currency]);

  const periodMetrics = useMemo(() => {
    const calcWeightedReturn = (
      selector: (t: (typeof tokens)[number]) => number
    ) => {
      if (totalPortfolioUsd <= 0) return 0;
      let weighted = 0;
      for (const {token, holding} of ownedItems) {
        const val = holding.quantity * token.price;
        weighted += (val / totalPortfolioUsd) * selector(token);
      }
      return weighted;
    };

    return {
      daily: portfolioChange24hPct,
      weekly: calcWeightedReturn((t) => t.change7d),
      monthly: calcWeightedReturn((t) => t.change1m),
      yearly: calcWeightedReturn((t) => t.change1y),
    };
  }, [ownedItems, totalPortfolioUsd, portfolioChange24hPct]);

  const activeTimeframePct = useMemo(() => {
    if (timeframe === '1H') {
      if (totalPortfolioUsd <= 0) return 0;
      return ownedItems.reduce(
        (acc, {token, holding}) =>
          acc +
          ((holding.quantity * token.price) / totalPortfolioUsd) *
            token.change1h,
        0
      );
    }
    if (timeframe === '24H') return periodMetrics.daily;
    if (timeframe === '7D') return periodMetrics.weekly;
    if (timeframe === '1M') return periodMetrics.monthly;
    if (timeframe === '1Y') return periodMetrics.yearly;
    return periodMetrics.yearly * 1.85;
  }, [timeframe, totalPortfolioUsd, ownedItems, periodMetrics]);

  // Calculate Available Balance (Stablecoins + Liquid Reserve) vs Crypto Asset Value
  const {availableBalanceUsd, cryptoAssetValueUsd} = useMemo(() => {
    let stableUsd = 0;
    for (const {token, holding} of ownedItems) {
      if (token.symbol === 'USDT' || token.symbol === 'USDC') {
        stableUsd += holding.quantity * token.price;
      }
    }
    const liquidAvailable =
      stableUsd > 0 ? stableUsd : totalPortfolioUsd * 0.18;
    return {
      availableBalanceUsd: liquidAvailable,
      cryptoAssetValueUsd: totalPortfolioUsd,
    };
  }, [ownedItems, totalPortfolioUsd]);

  const chartPositive = activeTimeframePct >= 0;
  const strokeColor = preferences.theme === 'dark' ? '#FFFFFF' : '#111111';

  return (
    <div className="space-y-5">
      {/* Continuous Live Market Ticker Marquee */}
      <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] py-2 overflow-hidden ticker-mask">
        <div className="animate-ticker-marquee items-center gap-2">
          {[...tickerTokens, ...tickerTokens].map((t, idx) => {
            const pos = t.change24h >= 0;
            return (
              <button
                key={`${t.id}-${idx}`}
                type="button"
                onClick={() => onSelectToken(t.id)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors shrink-0"
              >
                <TokenIcon token={t} size="xs" />
                <span className="text-xs font-semibold text-[#111111] dark:text-[#F4F4F5]">
                  {t.symbol}
                </span>
                <span className="text-xs font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA]">
                  {formatFiat(t.price, preferences.currency)}
                </span>
                <span
                  className={`text-xs font-mono tabular-nums font-medium ${
                    pos
                      ? 'text-[#111111] dark:text-white'
                      : 'text-[#71717A] dark:text-[#71717A]'
                  }`}
                >
                  {formatPercent(t.change24h)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Welcome Greeting Banner + Currency Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111111] dark:text-[#F4F4F5] tracking-tight">
            Welcome, Carl Agbada
          </h1>
          <p className="text-xs sm:text-sm text-[#71717A] dark:text-[#A1A1AA]">
            {preferences.walletName} · {ownedItems.length}{' '}
            {ownedItems.length === 1 ? 'Active Asset' : 'Active Assets'} ·{' '}
            {CURRENCY_RATES[preferences.currency].label}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* USD ($) / PHP (₱) Selector */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A]"
            role="group"
            aria-label="Currency selector"
          >
            <button
              type="button"
              onClick={() => updatePreferences({currency: 'USD'})}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                preferences.currency === 'USD'
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              USD — $
            </button>
            <button
              type="button"
              onClick={() => updatePreferences({currency: 'PHP'})}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                preferences.currency === 'PHP'
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              PHP — ₱
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenModal('add-asset')}
            aria-label="Add asset"
            title="Add Asset"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Full-Width Portfolio Balance & Performance Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-6 shadow-sm">
        {/* Continuous Floating Ambient Monochrome Depth Halos */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-black/[0.035] dark:bg-white/[0.05] blur-3xl animate-ambient-float"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/4 w-72 h-72 rounded-full bg-black/[0.025] dark:bg-white/[0.035] blur-3xl animate-ambient-float-alt"
        />

        <div className="relative z-10">
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
                  Total Portfolio Value
                </span>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[#F4F4F5] dark:bg-[#18181B] text-[#111111] dark:text-[#F4F4F5] border border-[#E4E4E7] dark:border-[#27272A]">
                  {preferences.currency} ({CURRENCY_RATES[preferences.currency].symbol})
                </span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2.5 sm:gap-3">
                <div className="text-2xl sm:text-4xl lg:text-5xl font-bold text-[#111111] dark:text-[#F4F4F5] tracking-tight leading-none break-all sm:break-normal">
                  <AnimatedBalance
                    usdValue={totalPortfolioUsd}
                    currency={preferences.currency}
                    hidden={preferences.hideAllBalances}
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updatePreferences({
                        hideAllBalances: !preferences.hideAllBalances,
                      })
                    }
                    aria-label={
                      preferences.hideAllBalances
                        ? 'Reveal portfolio balance'
                        : 'Hide portfolio balance'
                    }
                    title={
                      preferences.hideAllBalances
                        ? 'Show balances'
                        : 'Hide balances'
                    }
                    className="p-2 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors"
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
                    aria-label="Add asset or adjust balance"
                    title="Add"
                    className="p-2 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white hover:bg-[#111111] hover:text-white dark:hover:bg-white dark:hover:text-[#09090B] transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono tabular-nums text-xs font-semibold border ${
                    chartPositive
                      ? 'bg-[#111111]/10 dark:bg-white/10 text-[#111111] dark:text-white border-[#111111]/15 dark:border-white/15'
                      : 'bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] border-[#E4E4E7] dark:border-[#27272A]'
                  }`}
                >
                  {chartPositive ? (
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5" />
                  )}
                  {formatPercent(activeTimeframePct)} ({timeframe})
                </span>
                <span className="text-[#71717A] dark:text-[#A1A1AA] font-mono tabular-nums text-xs">
                  Today&apos;s PnL{' '}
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
              </div>
            </div>

            {/* Timeframe Switcher */}
            {preferences.sections.showPortfolioChart && (
              <div className="grid grid-cols-6 sm:flex items-center gap-1 p-1 rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] w-full sm:w-auto">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setTimeframe(tf)}
                    className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors whitespace-nowrap shrink-0 text-center ${
                      timeframe === tf
                        ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold shadow-xs'
                        : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Comprehensive Balance & Performance Breakdown Grid */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="px-3.5 py-2.5 rounded-xl bg-[#F4F4F5] dark:bg-[#09090B]/80 border border-[#E4E4E7] dark:border-[#27272A]">
              <p className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                Available Balance
              </p>
              <p className="mt-1 text-sm font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5] truncate">
                {formatFiat(availableBalanceUsd, preferences.currency, {
                  hide: preferences.hideAllBalances,
                })}
              </p>
            </div>

            <div className="px-3.5 py-2.5 rounded-xl bg-[#F4F4F5] dark:bg-[#09090B]/80 border border-[#E4E4E7] dark:border-[#27272A]">
              <p className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                Total Crypto Value
              </p>
              <p className="mt-1 text-sm font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5] truncate">
                {formatFiat(cryptoAssetValueUsd, preferences.currency, {
                  hide: preferences.hideAllBalances,
                })}
              </p>
            </div>

            {[
              {label: 'Today Return', val: periodMetrics.daily},
              {label: '7 Days Return', val: periodMetrics.weekly},
              {label: '30 Days Return', val: periodMetrics.monthly},
              {label: '1 Year Return', val: periodMetrics.yearly},
            ].map((stat) => {
              const pos = stat.val >= 0;
              return (
                <div
                  key={stat.label}
                  className="px-3.5 py-2.5 rounded-xl bg-[#F4F4F5] dark:bg-[#09090B]/80 border border-[#E4E4E7] dark:border-[#27272A]"
                >
                  <p className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA]">
                    {stat.label}
                  </p>
                  <p
                    className={`mt-1 text-sm font-mono tabular-nums font-semibold ${
                      pos
                        ? 'text-[#111111] dark:text-white'
                        : 'text-[#71717A] dark:text-[#A1A1AA]'
                    }`}
                  >
                    {formatPercent(stat.val)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Interactive Portfolio Chart */}
        {preferences.sections.showPortfolioChart && (
          <div className="relative z-10 mt-5 h-48 sm:h-60 w-full">
            {ownedItems.length === 0 ? (
              <div className="h-full flex items-center justify-center rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-dashed border-[#E4E4E7] dark:border-[#27272A] text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Add assets to visualize your historical portfolio performance.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={portfolioSeries}
                  margin={{top: 8, right: 4, left: 4, bottom: 0}}
                >
                  <defs>
                    <linearGradient
                      id="portfolioFill"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={strokeColor}
                        stopOpacity={0.2}
                      />
                      <stop
                        offset="100%"
                        stopColor={strokeColor}
                        stopOpacity={0.0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="rgba(161,161,170,0.14)"
                  />
                  <XAxis
                    dataKey="time"
                    axisLine={false}
                    tickLine={false}
                    tick={{fontSize: 11, fill: '#71717A'}}
                    minTickGap={28}
                  />
                  <YAxis domain={['auto', 'auto']} hide />
                  <Tooltip
                    cursor={{
                      stroke: '#71717A',
                      strokeWidth: 1,
                      strokeDasharray: '3 3',
                    }}
                    content={({active, payload}) => {
                      if (!active || !payload?.length) return null;
                      const point = payload[0].payload as {
                        time: string;
                        usdValue: number;
                      };
                      return (
                        <div className="px-3 py-2 rounded-lg bg-[#111113] border border-[#27272A] text-[#F4F4F5] shadow-xl">
                          <p className="text-[11px] text-[#A1A1AA]">
                            {point.time}
                          </p>
                          <p className="text-sm font-mono tabular-nums font-semibold mt-0.5 text-white">
                            {formatFiat(point.usdValue, preferences.currency, {
                              hide: preferences.hideAllBalances,
                            })}
                          </p>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke={strokeColor}
                    strokeWidth={2.25}
                    fill="url(#portfolioFill)"
                    animationDuration={350}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </section>

      {/* Philippine Banking Cards & Payment Methods Section */}
      <PhilippineCardsSection onOpenModal={onOpenModal} />

      {/* Quick Actions Tile Bar */}
      {preferences.sections.showQuickActions && (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <motion.button
            type="button"
            whileHover={{y: -2}}
            whileTap={{scale: 0.985}}
            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            onClick={() => onOpenModal('receive')}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#71717A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white flex items-center justify-center shrink-0">
              <ArrowDownLeft className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Receive
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                Deposit address
              </p>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{y: -2}}
            whileTap={{scale: 0.985}}
            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            onClick={() => onOpenModal('send')}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#71717A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white flex items-center justify-center shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Send
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                Demo transfer
              </p>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{y: -2}}
            whileTap={{scale: 0.985}}
            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            onClick={() => onOpenModal('swap')}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#71717A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Swap
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                Convert tokens
              </p>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{y: -2}}
            whileTap={{scale: 0.985}}
            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            onClick={() => onOpenModal('buy')}
            className="flex items-center gap-3 p-3.5 rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#71717A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Buy Crypto
              </p>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA] truncate">
                GCash · BPI · MariBank
              </p>
            </div>
          </motion.button>

          <motion.button
            type="button"
            whileHover={{y: -2}}
            whileTap={{scale: 0.985}}
            transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
            onClick={() => onOpenModal('add-asset')}
            className="col-span-2 sm:col-span-1 flex items-center gap-3 p-3.5 rounded-xl bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-white/15 dark:bg-black/10 flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold">Add Asset</p>
              <p className="text-[11px] text-white/70 dark:text-[#09090B]/70 truncate">
                Browse catalog
              </p>
            </div>
          </motion.button>
        </section>
      )}

      {/* Portfolio Assets Preview */}
      {preferences.sections.showAssetsPreview && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Spot Holdings
              </h2>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Select any market pair to inspect charts or adjust token quantities
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assets')}
              className="text-xs font-semibold text-[#111111] dark:text-white hover:underline whitespace-nowrap shrink-0"
            >
              View All Holdings →
            </button>
          </div>

          <AssetListTable
            items={ownedItems}
            onSelectToken={onSelectToken}
            onEditBalance={onEditBalance}
            onOpenAddAsset={() => onOpenModal('add-asset')}
          />
        </section>
      )}

      {/* Recent Activity Preview */}
      {preferences.sections.showRecentActivity && (
        <TransactionHistoryFeed
          title="Recent Activity"
          subtitle="Latest crypto transfers, swaps, and purchases with live statuses"
          maxItems={5}
          onViewAll={() => onNavigate('activity')}
          onSelectToken={onSelectToken}
        />
      )}
    </div>
  );
}
