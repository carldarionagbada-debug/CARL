'use client';

import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowDown,
  ArrowDownRight,
  ArrowUp,
  ArrowUpRight,
  Coins,
  Eye,
  EyeOff,
  MoreHorizontal,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import {motion} from 'motion/react';
import {useWallet} from '@/hooks/use-wallet-store';
import {formatFiat, formatPercent, formatTokenAmount} from '@/lib/crypto-data';
import {CryptoToken, PortfolioHolding} from '@/lib/types';
import {SparklineChart} from './sparkline-chart';
import {TokenIcon} from './token-icon';

interface AssetListTableProps {
  items: {token: CryptoToken; holding: PortfolioHolding; index: number}[];
  onSelectToken: (tokenId: string) => void;
  onEditBalance: (tokenId: string) => void;
  onOpenAddAsset: () => void;
  showReorderControls?: boolean;
}

export function AssetListTable({
  items,
  onSelectToken,
  onEditBalance,
  onOpenAddAsset,
  showReorderControls = true,
}: AssetListTableProps) {
  const {
    preferences,
    isFavorite,
    toggleFavorite,
    toggleTokenHidden,
    removeTokenFromWallet,
    reorderHoldings,
    holdings,
    totalPortfolioUsd,
  } = useWallet();

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenuId(null);
      }
    };
    if (openMenuId) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenuId]);

  const isCompact = preferences.layout === 'compact';

  if (items.length === 0) {
    return (
      <div className="py-14 px-6 text-center rounded-xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113]">
        <div className="w-11 h-11 mx-auto rounded-full bg-[#F4F4F5] dark:bg-[#18181B] flex items-center justify-center text-[#71717A] dark:text-[#A1A1AA] mb-3">
          <Coins className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-semibold text-[#111111] dark:text-[#F4F4F5]">
          No assets in your wallet
        </h3>
        <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] max-w-sm mx-auto mt-1">
          Add popular cryptocurrencies or import a token to start tracking your holdings.
        </p>
        <button
          type="button"
          onClick={onOpenAddAsset}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Assets
        </button>
      </div>
    );
  }

  return (
    <div
      ref={menuContainerRef}
      className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] overflow-visible shadow-sm"
    >
      {/* Table Header */}
      <div className="hidden md:grid grid-cols-[minmax(190px,1.5fr)_1fr_1fr_110px_130px_1fr_76px] items-center gap-4 px-5 py-3 border-b border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#09090B]/60 rounded-t-xl text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
        <span>Coin</span>
        <span className="text-right">Last Price</span>
        <span className="text-right">24h Change</span>
        <span className="text-right">7d Trend</span>
        <span className="text-right">Holdings</span>
        <span className="text-right">Total Value</span>
        <span className="text-right">Actions</span>
      </div>

      <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
        {items.map(({token, holding}, rowIdx) => {
          const totalValueUsd = holding.quantity * token.price;
          const weightPct =
            totalPortfolioUsd > 0 ? (totalValueUsd / totalPortfolioUsd) * 100 : 0;
          const hidden = preferences.hideAllBalances || Boolean(holding.hidden);
          const pos = token.change24h >= 0;
          const fav = isFavorite(token.id);
          const holdingIndex = holdings.findIndex((h) => h.tokenId === token.id);
          const menuOpen = openMenuId === token.id;

          return (
            <motion.div
              key={token.id}
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              transition={{
                duration: 0.22,
                delay: Math.min(rowIdx * 0.035, 0.25),
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={() => onSelectToken(token.id)}
              className={`group relative flex md:grid md:grid-cols-[minmax(190px,1.5fr)_1fr_1fr_110px_130px_1fr_76px] items-center justify-between gap-2 sm:gap-3 md:gap-4 px-3 sm:px-4 md:px-5 ${
                isCompact ? 'py-2.5' : 'py-3.5'
              } hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]/90 transition-colors cursor-pointer`}
            >
              {/* Asset Name & Logo */}
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 overflow-hidden md:flex-initial">
                <TokenIcon token={token} size={isCompact ? 'sm' : 'md'} />
                <div className="min-w-0 flex-1 overflow-hidden">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-sm font-semibold text-[#111111] dark:text-[#F4F4F5] shrink-0">
                      {token.symbol}
                    </span>
                    {fav && (
                      <Star
                        className="w-3 h-3 text-[#111111] dark:text-white shrink-0"
                        fill="currentColor"
                        aria-label="Favorited"
                      />
                    )}
                    <span className="hidden sm:inline md:hidden text-xs text-[#71717A] dark:text-[#A1A1AA] truncate">
                      · {token.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] sm:text-xs text-[#71717A] dark:text-[#A1A1AA] min-w-0 overflow-hidden">
                    <span className="hidden md:inline truncate">{token.name}</span>
                    <span
                      className={`md:hidden font-mono tabular-nums font-medium shrink-0 ${
                        pos
                          ? 'text-[#111111] dark:text-white'
                          : 'text-[#71717A] dark:text-[#A1A1AA]'
                      }`}
                    >
                      {formatPercent(token.change24h)}
                    </span>
                    <span className="hidden sm:inline md:hidden font-mono tabular-nums truncate">
                      · {formatFiat(token.price, preferences.currency)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Price (Desktop) */}
              <div className="hidden md:block text-right font-mono tabular-nums text-sm text-[#111111] dark:text-[#F4F4F5]">
                {formatFiat(token.price, preferences.currency)}
              </div>

              {/* 24h Change (Desktop) */}
              <div className="hidden md:flex items-center justify-end gap-1 font-mono tabular-nums text-xs font-medium">
                {pos ? (
                  <span className="inline-flex items-center gap-0.5 text-[#111111] dark:text-white">
                    <ArrowUpRight className="w-3.5 h-3.5" />
                    {formatPercent(token.change24h)}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 text-[#71717A] dark:text-[#A1A1AA]">
                    <ArrowDownRight className="w-3.5 h-3.5" />
                    {formatPercent(token.change24h)}
                  </span>
                )}
              </div>

              {/* Sparkline */}
              <div className="hidden md:flex justify-end">
                <SparklineChart
                  data={token.sparkline}
                  positive={pos}
                  height={isCompact ? 26 : 32}
                />
              </div>

              {/* Holdings */}
              <div className="hidden md:block text-right font-mono tabular-nums text-sm text-[#111111] dark:text-[#F4F4F5] truncate">
                {formatTokenAmount(holding.quantity, token.symbol, hidden)}
              </div>

              {/* Total Value & Mobile right stack */}
              <div className="text-right shrink-0 md:shrink md:min-w-0">
                <div className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F4F4F5] whitespace-nowrap">
                  {formatFiat(totalValueUsd, preferences.currency, {hide: hidden})}
                </div>
                <div className="hidden md:block text-[11px] font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA]">
                  {weightPct.toFixed(1)}% weight
                </div>
                <div className="md:hidden text-[11px] font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA] mt-0.5 whitespace-nowrap">
                  {formatTokenAmount(holding.quantity, token.symbol, hidden)}
                </div>
              </div>

              {/* Simple + Button + More Options Menu */}
              <div
                className="relative flex items-center justify-end gap-0.5 sm:gap-1 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => onEditBalance(token.id)}
                  aria-label={`Adjust ${token.name} balance`}
                  title={`Adjust ${token.symbol} balance`}
                  className="p-1.5 sm:p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#E4E4E7]/60 dark:hover:bg-[#27272A] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenuId(menuOpen ? null : token.id)
                  }
                  aria-label={`More options for ${token.name}`}
                  className="p-1.5 sm:p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#E4E4E7]/60 dark:hover:bg-[#27272A] transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 top-full mt-1 w-48 rounded-lg bg-white dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] shadow-xl py-1.5 z-30">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        onSelectToken(token.id);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] flex items-center gap-2"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                      Market Details
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        onEditBalance(token.id);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] flex items-center gap-2"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                      Adjust Quantity
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleTokenHidden(token.id);
                        setOpenMenuId(null);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] flex items-center gap-2"
                    >
                      {holding.hidden ? (
                        <>
                          <Eye className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                          Show Balance
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                          Hide Balance
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleFavorite(token.id);
                        setOpenMenuId(null);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] flex items-center gap-2"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          fav
                            ? 'text-[#111111] dark:text-white'
                            : 'text-[#71717A] dark:text-[#A1A1AA]'
                        }`}
                        fill={fav ? 'currentColor' : 'none'}
                      />
                      {fav ? 'Remove Favorite' : 'Add to Watchlist'}
                    </button>

                    {showReorderControls && holdings.length > 1 && (
                      <>
                        <div className="my-1 border-t border-[#E4E4E7] dark:border-[#27272A]" />
                        <button
                          type="button"
                          disabled={holdingIndex <= 0}
                          onClick={() => {
                            reorderHoldings(holdingIndex, holdingIndex - 1);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] disabled:opacity-35 flex items-center gap-2"
                        >
                          <ArrowUp className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                          Move Up
                        </button>
                        <button
                          type="button"
                          disabled={holdingIndex >= holdings.length - 1}
                          onClick={() => {
                            reorderHoldings(holdingIndex, holdingIndex + 1);
                            setOpenMenuId(null);
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] disabled:opacity-35 flex items-center gap-2"
                        >
                          <ArrowDown className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                          Move Down
                        </button>
                      </>
                    )}

                    <div className="my-1 border-t border-[#E4E4E7] dark:border-[#27272A]" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenuId(null);
                        removeTokenFromWallet(token.id);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] flex items-center gap-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove Asset
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
