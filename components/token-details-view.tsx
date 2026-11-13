'use client';

import React, {useMemo, useState} from 'react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowLeftRight,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {
  CURRENCY_RATES,
  formatFiat,
  formatPercent,
  formatTokenAmount,
  getTokenHistoricalSeries,
} from '@/lib/crypto-data';
import {QuickActionType, Timeframe} from '@/lib/types';
import {TokenIcon} from './token-icon';

interface TokenDetailsViewProps {
  tokenId: string;
  backLabel: string;
  onBack: () => void;
  onOpenModal: (modal: QuickActionType, tokenId?: string) => void;
  onEditBalance: (tokenId: string) => void;
}

const TIMEFRAMES: Timeframe[] = ['1H', '24H', '7D', '1M', '1Y', 'ALL'];

export function TokenDetailsView({
  tokenId,
  backLabel,
  onBack,
  onOpenModal,
  onEditBalance,
}: TokenDetailsViewProps) {
  const {
    tokens,
    transactions,
    preferences,
    isTokenInWallet,
    isFavorite,
    getHolding,
    addTokenToWallet,
    removeTokenFromWallet,
    toggleFavorite,
  } = useWallet();

  const [timeframe, setTimeframe] = useState<Timeframe>('7D');
  const [bottomTab, setBottomTab] = useState<'orderbook' | 'trades' | 'info'>('orderbook');

  const token = tokens.find((t) => t.id === tokenId);
  const holding = getHolding(tokenId);
  const inWallet = isTokenInWallet(tokenId);
  const fav = isFavorite(tokenId);

  const chartSeries = useMemo(() => {
    if (!token) return [];
    const raw = getTokenHistoricalSeries(token, timeframe);
    const rate = CURRENCY_RATES[preferences.currency].rate;
    const baseVol = Math.max(1000, token.volume24h / raw.length);
    return raw.map((pt, idx) => {
      const prev = raw[Math.max(0, idx - 1)]?.price ?? pt.price;
      const moveRatio = Math.abs(pt.price - prev) / Math.max(0.000001, prev);
      const vol = Number((baseVol * (0.45 + moveRatio * 35)).toFixed(0));
      return {
        time: pt.time,
        price: pt.price * rate,
        usdPrice: pt.price,
        volume: vol,
      };
    });
  }, [token, timeframe, preferences.currency]);

  const tokenTransactions = useMemo(
    () =>
      transactions.filter(
        (tx) => tx.tokenId === tokenId || tx.toTokenId === tokenId
      ),
    [transactions, tokenId]
  );

  // Simulated order book rows mirroring Binance depth layout
  const orderBookRows = useMemo(() => {
    if (!token) return [];
    const step = token.price >= 100 ? 0.5 : token.price >= 1 ? 0.005 : 0.0001;
    return Array.from({length: 5}, (_, i) => {
      const offset = (i + 1) * step;
      return {
        bidQty: (18420 / Math.max(0.01, token.price) * (1 + i * 0.45)).toFixed(2),
        bidPrice: token.price - offset,
        askPrice: token.price + offset,
        askQty: (14280 / Math.max(0.01, token.price) * (1 + i * 0.38)).toFixed(2),
      };
    });
  }, [token]);

  if (!token) {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
          Token not found.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B]"
        >
          Go Back
        </button>
      </div>
    );
  }

  const periodPct =
    timeframe === '1H'
      ? token.change1h
      : timeframe === '24H'
      ? token.change24h
      : timeframe === '7D'
      ? token.change7d
      : timeframe === '1M'
      ? token.change1m
      : timeframe === '1Y'
      ? token.change1y
      : token.change1y * 1.85;

  const positive = periodPct >= 0;
  const strokeColor = positive ? '#A1A1AA' : '#52525B';
  const holdingValueUsd = (holding?.quantity ?? 0) * token.price;
  const hidden = preferences.hideAllBalances || Boolean(holding?.hidden);

  return (
    <div className="space-y-4">
      {/* Top Pair Navigation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {backLabel}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleFavorite(token.id)}
            aria-label={fav ? 'Remove from watchlist' : 'Add to watchlist'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              fav
                ? 'border-[#111111]/40 dark:border-white/40 bg-[#F4F4F5] dark:bg-[#27272A] text-[#111111] dark:text-white'
                : 'border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
            }`}
          >
            <Star className="w-3.5 h-3.5" fill={fav ? 'currentColor' : 'none'} />
            {fav ? 'Watchlisted' : 'Favorite'}
          </button>

          {inWallet ? (
            <button
              type="button"
              onClick={() => removeTokenFromWallet(token.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA] text-xs font-medium hover:text-[#111111] dark:hover:text-white hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          ) : (
            <button
              type="button"
              onClick={() => addTokenToWallet(token.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111111] text-white dark:bg-white dark:text-[#09090B] text-xs font-semibold hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add to Wallet
            </button>
          )}
        </div>
      </div>

      {/* Main Ticker Header Bar */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
          <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
            <TokenIcon token={token} size="xl" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <h1 className="text-xl sm:text-2xl font-bold text-[#111111] dark:text-[#F4F4F5] tracking-tight">
                  {token.symbol}/USDT
                </h1>
                <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  {token.name} · {token.category}
                </span>
              </div>

              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-2xl sm:text-3xl font-mono tabular-nums font-bold text-[#111111] dark:text-[#F4F4F5] break-all sm:break-normal">
                  {formatFiat(token.price, preferences.currency)}
                </span>
                <span
                  className={`text-xs sm:text-sm font-mono tabular-nums font-medium ${
                    positive
                      ? 'text-[#111111] dark:text-[#F4F4F5]'
                      : 'text-[#71717A] dark:text-[#A1A1AA]'
                  }`}
                >
                  {formatPercent(periodPct)} ({timeframe})
                </span>
              </div>
            </div>
          </div>

          {/* 24h High / Low / Volume Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 text-xs">
            <div>
              <p className="text-[#71717A] dark:text-[#A1A1AA]">24h High</p>
              <p className="mt-0.5 font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                {formatFiat(token.high24h, preferences.currency)}
              </p>
            </div>
            <div>
              <p className="text-[#71717A] dark:text-[#A1A1AA]">24h Low</p>
              <p className="mt-0.5 font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                {formatFiat(token.low24h, preferences.currency)}
              </p>
            </div>
            <div>
              <p className="text-[#71717A] dark:text-[#A1A1AA]">24h Vol ({token.symbol})</p>
              <p className="mt-0.5 font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                {formatFiat(token.volume24h / Math.max(0.01, token.price), 'USD', {
                  compact: true,
                }).replace('$', '')}
              </p>
            </div>
            <div>
              <p className="text-[#71717A] dark:text-[#A1A1AA]">24h Vol (USD)</p>
              <p className="mt-0.5 font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                {formatFiat(token.volume24h, preferences.currency, {compact: true})}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Chart + Position Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Price + Volume Chart */}
        <section className="xl:col-span-8 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-[#E4E4E7] dark:border-[#27272A]">
            <div className="grid grid-cols-6 sm:flex items-center gap-1 w-full sm:w-auto">
              {TIMEFRAMES.map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`px-2 sm:px-2.5 py-1.5 sm:py-1 rounded text-xs font-mono font-medium text-center transition-colors whitespace-nowrap shrink-0 ${
                    timeframe === tf
                      ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                      : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
                  }`}
                >
                  {tf}
                </button>
              ))}
            </div>
            <span className="hidden sm:inline text-xs font-mono text-[#71717A] dark:text-[#A1A1AA]">
              Price & Volume
            </span>
          </div>

          <div className="mt-4 h-56 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartSeries}
                margin={{top: 8, right: 2, left: 2, bottom: 0}}
              >
                <defs>
                  <linearGradient id="tokenDetailFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={strokeColor} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={strokeColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(161,161,170,0.16)"
                />
                <XAxis
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  tick={{fontSize: 10, fill: '#71717A'}}
                  minTickGap={24}
                />
                <YAxis yAxisId="price" domain={['auto', 'auto']} orientation="right" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#71717A'}} width={48} />
                <YAxis yAxisId="vol" domain={[0, 'dataMax * 4']} hide />
                <Tooltip
                  cursor={{stroke: '#71717A', strokeWidth: 1, strokeDasharray: '3 3'}}
                  content={({active, payload}) => {
                    if (!active || !payload?.length) return null;
                    const pt = payload[0].payload as {
                      time: string;
                      usdPrice: number;
                      volume: number;
                    };
                    return (
                      <div className="px-3 py-2 rounded-lg bg-[#18181B] border border-[#27272A] text-[#F4F4F5] shadow-lg">
                        <p className="text-[11px] text-[#A1A1AA]">{pt.time}</p>
                        <p className="text-sm font-mono tabular-nums font-medium mt-0.5">
                          {formatFiat(pt.usdPrice, preferences.currency)}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-[#A1A1AA] mt-0.5">
                          Vol: {formatFiat(pt.volume, preferences.currency, {compact: true})}
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  yAxisId="vol"
                  dataKey="volume"
                  fill={strokeColor}
                  opacity={0.25}
                  barSize={6}
                  radius={[2, 2, 0, 0]}
                />
                <Area
                  yAxisId="price"
                  type="monotone"
                  dataKey="price"
                  stroke={strokeColor}
                  strokeWidth={2}
                  fill="url(#tokenDetailFill)"
                  animationDuration={320}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Horizontal Performance Strip (Today / 7 Days / 30 Days / 1 Year) */}
          <div className="mt-4 pt-4 border-t border-[#E4E4E7] dark:border-[#27272A] grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              {label: 'Today', val: token.change24h},
              {label: '7 Days', val: token.change7d},
              {label: '30 Days', val: token.change1m},
              {label: '1 Year', val: token.change1y},
            ].map((item) => {
              const p = item.val >= 0;
              return (
                <div key={item.label} className="text-center sm:text-left">
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    {item.label}
                  </p>
                  <p
                    className={`mt-0.5 text-sm font-mono tabular-nums font-medium ${
                      p
                        ? 'text-[#111111] dark:text-[#F4F4F5]'
                        : 'text-[#71717A] dark:text-[#A1A1AA]'
                    }`}
                  >
                    {formatPercent(item.val)}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Holdings & Trade Actions Card */}
        <section className="xl:col-span-4 rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-5 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Your Position
              </h2>
              {inWallet && (
                <button
                  type="button"
                  onClick={() => onEditBalance(token.id)}
                  aria-label="Adjust balance"
                  title="Adjust balance"
                  className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] text-[#111111] dark:text-[#F4F4F5] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {inWallet ? (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    Total Holding Value
                  </p>
                  <p className="mt-1 text-3xl font-mono tabular-nums font-bold text-[#111111] dark:text-[#F4F4F5]">
                    {formatFiat(holdingValueUsd, preferences.currency, {
                      hide: hidden,
                    })}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between text-sm">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">
                    Quantity
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5]">
                    {formatTokenAmount(
                      holding?.quantity ?? 0,
                      token.symbol,
                      hidden
                    )}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-4 p-4 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A]">
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] leading-relaxed">
                  {token.name} is not currently in your wallet. Add it to track your holdings and portfolio allocation.
                </p>
                <button
                  type="button"
                  onClick={() => addTokenToWallet(token.id)}
                  className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add {token.symbol} to Wallet
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#E4E4E7] dark:border-[#27272A]">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenModal('buy', token.id)}
                className="py-2.5 px-4 rounded-lg text-sm font-bold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
              >
                BUY
              </button>
              <button
                type="button"
                disabled={!inWallet}
                onClick={() => onOpenModal('send', token.id)}
                className="py-2.5 px-4 rounded-lg text-sm font-bold border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] text-[#111111] dark:text-[#F4F4F5] disabled:opacity-40 hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors"
              >
                SEND
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onOpenModal('receive', token.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                Deposit
              </button>
              <button
                type="button"
                disabled={!inWallet}
                onClick={() => onOpenModal('swap', token.id)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] disabled:opacity-40 hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Swap
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Tabbed Bottom Section (Order Book / Trades / Info) */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-hidden">
        <div className="flex items-center gap-5 sm:gap-6 px-4 sm:px-5 border-b border-[#E4E4E7] dark:border-[#27272A] overflow-x-auto">
          {(
            [
              {id: 'orderbook', label: 'Order Book'},
              {id: 'trades', label: `${token.symbol} Activity`},
              {id: 'info', label: 'Info'},
            ] as const
          ).map((tab) => {
            const active = bottomTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBottomTab(tab.id)}
                className={`relative py-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[#111111] dark:text-[#F4F4F5]'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute bottom-0 inset-x-0 h-0.5 bg-[#111111] dark:bg-white rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-5">
          {bottomTab === 'orderbook' && (
            <div className="space-y-2">
              <div className="grid grid-cols-4 text-[11px] sm:text-xs text-[#71717A] dark:text-[#A1A1AA] pb-2">
                <span>Bid Qty</span>
                <span className="text-right pr-2 sm:pr-3">Bid Price</span>
                <span className="pl-2 sm:pl-3">Ask Price</span>
                <span className="text-right">Ask Qty</span>
              </div>
              <div className="space-y-1.5 font-mono tabular-nums text-[11px] sm:text-xs">
                {orderBookRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-4 items-center py-1">
                    <span className="text-[#111111] dark:text-[#F4F4F5] truncate">
                      {row.bidQty}
                    </span>
                    <span className="text-right pr-2 sm:pr-3 text-[#111111] dark:text-[#F4F4F5] font-medium truncate">
                      {formatFiat(row.bidPrice, preferences.currency)}
                    </span>
                    <span className="pl-2 sm:pl-3 text-[#71717A] dark:text-[#A1A1AA] font-medium truncate">
                      {formatFiat(row.askPrice, preferences.currency)}
                    </span>
                    <span className="text-right text-[#111111] dark:text-[#F4F4F5] truncate">
                      {row.askQty}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {bottomTab === 'trades' && (
            <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
              {tokenTransactions.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  No demo activity recorded for {token.symbol} yet.
                </div>
              ) : (
                tokenTransactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5] capitalize">
                        {tx.type === 'swap'
                          ? `Swap ${tx.tokenSymbol} → ${tx.toTokenSymbol}`
                          : `${tx.type} ${tx.tokenSymbol}`}
                      </p>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">
                        {new Date(tx.timestamp).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        · {tx.status}
                      </p>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <p
                        className={`text-sm font-medium ${
                          tx.type === 'send'
                            ? 'text-[#71717A] dark:text-[#A1A1AA]'
                            : 'text-[#111111] dark:text-[#F4F4F5]'
                        }`}
                      >
                        {tx.type === 'send' ? '-' : '+'}
                        {tx.toTokenId === token.id ? tx.toAmount : tx.amount}{' '}
                        {token.symbol}
                      </p>
                      <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                        {formatFiat(tx.usdValueAtTime, preferences.currency)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {bottomTab === 'info' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-5">
                <div>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    Market Cap
                  </p>
                  <p className="mt-1 text-sm font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                    {formatFiat(token.marketCap, preferences.currency, {
                      compact: true,
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    Circulating Supply
                  </p>
                  <p className="mt-1 text-sm font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                    {token.circulatingSupply}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    Primary Network
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#111111] dark:text-[#F4F4F5]">
                    {token.network}
                  </p>
                </div>
              </div>
              <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A]">
                <h3 className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
                  About {token.name}
                </h3>
                <p className="mt-1.5 text-sm text-[#111111] dark:text-[#F4F4F5] leading-relaxed">
                  {token.description}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
