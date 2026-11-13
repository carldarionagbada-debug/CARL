'use client';

import React, {useMemo, useState} from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Search,
  Send,
  X,
} from 'lucide-react';
import {AnimatePresence, motion} from 'motion/react';
import {useWallet} from '@/hooks/use-wallet-store';
import {formatFiat} from '@/lib/crypto-data';
import {TransactionRecord, TransactionType} from '@/lib/types';
import {TokenIcon} from './token-icon';

interface TransactionHistoryFeedProps {
  title?: string;
  subtitle?: string;
  maxItems?: number;
  showFilters?: boolean;
  onViewAll?: () => void;
  onSelectToken?: (tokenId: string) => void;
}

const TYPE_META: Record<
  TransactionType,
  {
    label: string;
    verb: string;
    icon: React.ComponentType<{className?: string}>;
  }
> = {
  receive: {label: 'Receive', verb: 'Received', icon: ArrowDownLeft},
  send: {label: 'Send', verb: 'Sent', icon: Send},
  swap: {label: 'Swap', verb: 'Swapped', icon: ArrowLeftRight},
  buy: {label: 'Buy', verb: 'Bought', icon: CreditCard},
};

function formatFeedTimestamp(iso: string): {
  dateTime: string;
  relative: string;
} {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return {dateTime: '—', relative: ''};
  }

  const dateTime = date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  let relative = '';
  if (diffMs >= 0) {
    if (diffMins < 1) relative = 'Just now';
    else if (diffMins < 60) relative = `${diffMins}m ago`;
    else if (diffMins < 1440) relative = `${Math.floor(diffMins / 60)}h ago`;
    else {
      const diffDays = Math.floor(diffMins / 1440);
      relative = diffDays <= 30 ? `${diffDays}d ago` : '';
    }
  }

  return {dateTime, relative};
}

export function TransactionHistoryFeed({
  title = 'Transaction History',
  subtitle,
  maxItems,
  showFilters = false,
  onViewAll,
  onSelectToken,
}: TransactionHistoryFeedProps) {
  const {tokens, transactions, preferences, addToast} = useWallet();
  const [filter, setFilter] = useState<'all' | TransactionType>('all');
  const [search, setSearch] = useState('');
  const [selectedTx, setSelectedTx] = useState<TransactionRecord | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (showFilters && filter !== 'all' && tx.type !== filter) return false;
      if (showFilters && q) {
        return (
          tx.tokenSymbol.toLowerCase().includes(q) ||
          (tx.toTokenSymbol && tx.toTokenSymbol.toLowerCase().includes(q)) ||
          tx.counterparty.toLowerCase().includes(q) ||
          tx.txHash.toLowerCase().includes(q) ||
          tx.status.toLowerCase().includes(q)
        );
      }
      return true;
    });
    return typeof maxItems === 'number' ? list.slice(0, maxItems) : list;
  }, [transactions, showFilters, filter, search, maxItems]);

  const handleCopyHash = (hash: string) => {
    navigator.clipboard?.writeText(hash).catch(() => {});
    setCopiedHash(true);
    addToast({title: 'Transaction hash copied'});
    setTimeout(() => setCopiedHash(false), 1500);
  };

  return (
    <section className="space-y-3">
      {(title || onViewAll) && (
        <div className="flex items-center justify-between gap-3">
          <div>
            {title && (
              <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          {onViewAll && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] dark:text-white hover:underline whitespace-nowrap shrink-0"
            >
              View All
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {showFilters && (
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 md:max-w-md">
            <Search className="w-4 h-4 text-[#71717A] dark:text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by asset, counterparty, status, or hash..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
            />
          </div>

          <div className="grid grid-cols-5 sm:flex items-center gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A]">
            {(['all', 'receive', 'send', 'swap', 'buy'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilter(t)}
                className={`px-2 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-medium capitalize text-center transition-colors whitespace-nowrap shrink-0 ${
                  filter === t
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      )}

      {filteredTransactions.length === 0 ? (
        <div className="py-12 px-6 text-center rounded-xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113]">
          <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5]">
            No matching crypto transactions
          </p>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-1">
            Try a different filter or execute a Send, Swap, or Buy action.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] divide-y divide-[#E4E4E7] dark:divide-[#27272A] overflow-hidden">
          {filteredTransactions.map((tx, idx) => {
            const token = tokens.find((t) => t.id === tx.tokenId);
            const toToken = tx.toTokenId
              ? tokens.find((t) => t.id === tx.toTokenId)
              : undefined;
            const meta = TYPE_META[tx.type];
            const ActionIcon = meta.icon;
            const {dateTime, relative} = formatFeedTimestamp(tx.timestamp);
            const isConfirmed = tx.status === 'Confirmed';

            return (
              <motion.button
                key={tx.id}
                type="button"
                onClick={() => setSelectedTx(tx)}
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{
                  duration: 0.24,
                  delay: Math.min(idx * 0.04, 0.3),
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{x: 2}}
                whileTap={{scale: 0.995}}
                className="group w-full text-left flex items-center justify-between gap-2.5 sm:gap-4 px-3.5 sm:px-5 py-3.5 hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
              >
                {/* Asset Icon + Activity Badge + Details */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1 overflow-hidden">
                  <div className="relative shrink-0 transition-transform duration-200 group-hover:scale-105">
                    {tx.type === 'swap' && token && toToken ? (
                      <div className="relative flex items-center">
                        <TokenIcon token={token} size="md" />
                        <motion.div
                          animate={{x: [0, -1.5, 0]}}
                          transition={{
                            duration: 3.4,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          className="-ml-3 ring-2 ring-white dark:ring-[#111113] rounded-full"
                        >
                          <TokenIcon token={toToken} size="sm" />
                        </motion.div>
                      </div>
                    ) : token ? (
                      <TokenIcon token={token} size="md" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center text-xs font-mono font-semibold text-[#111111] dark:text-[#F4F4F5]">
                        {tx.tokenSymbol.slice(0, 2)}
                      </div>
                    )}
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-center"
                    >
                      <ActionIcon className="w-2.5 h-2.5 text-[#111111] dark:text-[#F4F4F5]" />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5] truncate">
                        {tx.type === 'swap'
                          ? `${meta.verb} ${tx.tokenSymbol} → ${tx.toTokenSymbol}`
                          : `${meta.verb} ${tx.tokenSymbol}`}
                      </p>
                      <span
                        className={`relative inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                          isConfirmed
                            ? 'bg-[#F4F4F5] dark:bg-[#18181B] border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5]'
                            : 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] border-transparent'
                        }`}
                      >
                        {isConfirmed ? (
                          <CheckCircle2 className="w-2.5 h-2.5" />
                        ) : (
                          <span className="relative flex items-center justify-center">
                            <motion.span
                              aria-hidden="true"
                              animate={{scale: [1, 1.85], opacity: [0.55, 0]}}
                              transition={{
                                duration: 1.8,
                                repeat: Infinity,
                                ease: 'easeOut',
                              }}
                              className="absolute inset-0 rounded-full border border-current"
                            />
                            <motion.span
                              animate={{rotate: [0, 360]}}
                              transition={{
                                duration: 6,
                                repeat: Infinity,
                                ease: 'linear',
                              }}
                              className="inline-flex"
                            >
                              <Clock className="w-2.5 h-2.5" />
                            </motion.span>
                          </span>
                        )}
                        {tx.status}
                      </span>
                    </div>

                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                      <span className="truncate max-w-[160px] sm:max-w-[220px]">
                        {tx.counterparty}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time
                        dateTime={tx.timestamp}
                        className="font-mono tabular-nums whitespace-nowrap"
                      >
                        {dateTime}
                        {relative ? ` (${relative})` : ''}
                      </time>
                    </div>
                  </div>
                </div>

                {/* Amount & Fiat Value */}
                <div className="text-right font-mono tabular-nums shrink-0">
                  <p
                    className={`text-xs sm:text-sm font-semibold whitespace-nowrap ${
                      tx.type === 'send'
                        ? 'text-[#71717A] dark:text-[#A1A1AA]'
                        : 'text-[#111111] dark:text-[#F4F4F5]'
                    }`}
                  >
                    {tx.type === 'send' ? '-' : '+'}
                    {tx.type === 'swap' ? tx.toAmount : tx.amount}{' '}
                    {tx.type === 'swap' ? tx.toTokenSymbol : tx.tokenSymbol}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[#71717A] dark:text-[#A1A1AA] whitespace-nowrap">
                    {formatFiat(tx.usdValueAtTime, preferences.currency, {
                      hide: preferences.hideAllBalances,
                    })}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      {/* Transaction Receipt Modal */}
      <AnimatePresence>
        {selectedTx && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              onClick={() => setSelectedTx(null)}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            />
            <motion.div
              initial={{opacity: 0, scale: 0.96, y: 10}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.96, y: 10}}
              transition={{duration: 0.18, ease: [0.16, 1, 0.3, 1]}}
              className="relative z-10 w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] p-4 sm:p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
                <div className="flex items-center gap-3 min-w-0">
                  {(() => {
                    const tok = tokens.find((t) => t.id === selectedTx.tokenId);
                    return tok ? <TokenIcon token={tok} size="sm" /> : null;
                  })()}
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5] capitalize truncate">
                      {selectedTx.type} Receipt
                    </h3>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                      {selectedTx.status === 'Confirmed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                      )}
                      <span>{selectedTx.status}</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  aria-label="Close receipt"
                  className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">Amount</span>
                  <span className="font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                    {selectedTx.amount} {selectedTx.tokenSymbol}
                    {selectedTx.type === 'swap' && selectedTx.toAmount
                      ? ` → ${selectedTx.toAmount} ${selectedTx.toTokenSymbol}`
                      : ''}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">Value</span>
                  <span className="font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5]">
                    {formatFiat(selectedTx.usdValueAtTime, preferences.currency, {
                      hide: preferences.hideAllBalances,
                    })}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">
                    Timestamp
                  </span>
                  <span className="font-mono text-xs text-[#111111] dark:text-[#F4F4F5]">
                    {formatFeedTimestamp(selectedTx.timestamp).dateTime}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">
                    Counterparty
                  </span>
                  <span className="font-mono text-xs text-[#111111] dark:text-[#F4F4F5]">
                    {selectedTx.counterparty}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">
                    Network Fee
                  </span>
                  <span className="font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5]">
                    {formatFiat(selectedTx.networkFeeUsd, preferences.currency)}
                  </span>
                </div>

                <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#27272A]">
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                    Transaction Hash
                  </p>
                  <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B]">
                    <span className="font-mono text-xs text-[#111111] dark:text-[#F4F4F5] truncate">
                      {selectedTx.txHash}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyHash(selectedTx.txHash)}
                      className="p-1.5 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]"
                      aria-label="Copy transaction hash"
                    >
                      {copiedHash ? (
                        <Check className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {onSelectToken && (
                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const id = selectedTx.tokenId;
                        setSelectedTx(null);
                        onSelectToken(id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
                    >
                      View {selectedTx.tokenSymbol} Market
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
