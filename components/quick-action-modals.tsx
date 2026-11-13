'use client';

import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  ArrowDownUp,
  Check,
  Copy,
  CreditCard,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {CURRENCY_RATES, formatFiat, formatPercent, getDemoWalletAddress} from '@/lib/crypto-data';
import {QuickActionType} from '@/lib/types';
import {TokenIcon} from './token-icon';

interface QuickActionModalsProps {
  activeModal: QuickActionType | null;
  initialTokenId?: string | null;
  editingTokenId?: string | null;
  onClose: () => void;
  onCloseEditQuantity: () => void;
}

function DemoQrMatrix({seed}: {seed: string}) {
  const size = 15;
  const cells: boolean[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = r >= size - 4 ? r - (size - 4) : r;
        const lc = c >= size - 4 ? c - (size - 4) : c;
        const border = lr === 0 || lr === 3 || lc === 0 || lc === 3;
        const center = lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2;
        cells.push(border || center);
      } else {
        const charCode = seed.charCodeAt((r * size + c) % seed.length);
        cells.push(((charCode + r * 7 + c * 13) % 3) !== 0);
      }
    }
  }

  return (
    <div
      className="grid gap-1 p-3 sm:p-4 rounded-xl bg-white border border-[#E4E4E7]"
      style={{gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`}}
      aria-label="Demo wallet QR code"
    >
      {cells.map((filled, idx) => (
        <div
          key={idx}
          className={`w-2.5 h-2.5 rounded-[2px] ${
            filled ? 'bg-[#09090B]' : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
}

export function QuickActionModals({
  activeModal,
  initialTokenId,
  editingTokenId,
  onClose,
  onCloseEditQuantity,
}: QuickActionModalsProps) {
  const isOpen = Boolean(activeModal) || Boolean(editingTokenId);
  const modalKey = editingTokenId
    ? `edit-${editingTokenId}`
    : `${activeModal || 'none'}-${initialTokenId || 'default'}`;

  const handleModalClose = () => {
    if (editingTokenId) {
      onCloseEditQuantity();
    } else {
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.16}}
            onClick={handleModalClose}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />

          <QuickActionModalInner
            key={modalKey}
            activeModal={activeModal}
            initialTokenId={initialTokenId}
            editingTokenId={editingTokenId}
            onClose={onClose}
            onCloseEditQuantity={onCloseEditQuantity}
            handleModalClose={handleModalClose}
          />
        </div>
      )}
    </AnimatePresence>
  );
}

function QuickActionModalInner({
  activeModal,
  initialTokenId,
  editingTokenId,
  onClose,
  onCloseEditQuantity,
  handleModalClose,
}: QuickActionModalsProps & {handleModalClose: () => void}) {
  const {
    tokens,
    holdings,
    preferences,
    totalPortfolioUsd,
    isTokenInWallet,
    isFavorite,
    addTokenToWallet,
    removeTokenFromWallet,
    toggleFavorite,
    updateTokenQuantity,
    setTotalPortfolioUsd,
    batchUpdateHoldings,
    createCustomToken,
    executeDemoSend,
    executeDemoSwap,
    executeDemoBuy,
    addToast,
  } = useWallet();

  const ownedTokens = useMemo(
    () =>
      holdings
        .map((h) => tokens.find((t) => t.id === h.tokenId))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [holdings, tokens]
  );

  const fallbackOwned = ownedTokens[0]?.id || tokens[0]?.id || 'ethereum';
  const targetId = initialTokenId || fallbackOwned;
  const initialFromId = ownedTokens.some((t) => t.id === targetId)
    ? targetId
    : fallbackOwned;
  const initialOtherId =
    tokens.find((t) => t.id !== initialFromId)?.id || 'solana';
  const initialEditHolding = editingTokenId
    ? holdings.find((item) => item.tokenId === editingTokenId)
    : undefined;

  const [receiveTokenId, setReceiveTokenId] = useState<string>(targetId);
  const [copied, setCopied] = useState(false);

  const [sendTokenId, setSendTokenId] = useState<string>(initialFromId);
  const [sendRecipient, setSendRecipient] = useState('0x89F2...4C19');
  const [sendAmount, setSendAmount] = useState('0.25');

  const [fromTokenId, setFromTokenId] = useState<string>(initialFromId);
  const [toTokenId, setToTokenId] = useState<string>(initialOtherId);
  const [swapAmount, setSwapAmount] = useState('0.25');

  const [buyTokenId, setBuyTokenId] = useState<string>(targetId);
  const [buyUsdAmount, setBuyUsdAmount] = useState('250');
  const [paymentMethod, setPaymentMethod] = useState('GCash •••• 8821');

  const [addTab, setAddTab] = useState<'catalog' | 'import'>(
    activeModal === 'custom-token' ? 'import' : 'catalog'
  );
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'added' | 'favorites'>('all');

  const [tokenNameInput, setTokenNameInput] = useState('');
  const [tokenSymbolInput, setTokenSymbolInput] = useState('');
  const [tokenLogoInput, setTokenLogoInput] = useState('');
  const [tokenPriceInput, setTokenPriceInput] = useState('');
  const [tokenQtyInput, setTokenQtyInput] = useState('');

  const [editQtyValue, setEditQtyValue] = useState(
    initialEditHolding ? String(initialEditHolding.quantity) : '0'
  );

  const currencyInfo = CURRENCY_RATES[preferences.currency];
  const [balanceEditMode, setBalanceEditMode] = useState<'total' | 'tokens'>('total');
  const [targetTotalInput, setTargetTotalInput] = useState(() => {
    const converted = totalPortfolioUsd * currencyInfo.rate;
    return converted.toFixed(currencyInfo.decimals);
  });
  const [tokenQtyMap, setTokenQtyMap] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const h of holdings) {
      map[h.tokenId] = String(h.quantity);
    }
    return map;
  });

  const filteredCatalogTokens = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return tokens.filter((t) => {
      if (catalogFilter === 'added' && !isTokenInWallet(t.id)) return false;
      if (catalogFilter === 'favorites' && !isFavorite(t.id)) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.symbol.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
      );
    });
  }, [tokens, catalogSearch, catalogFilter, isTokenInWallet, isFavorite]);

  const handleCopyAddress = (addr: string) => {
    navigator.clipboard?.writeText(addr).catch(() => {});
    setCopied(true);
    addToast({title: 'Demo address copied to clipboard', variant: 'success'});
    setTimeout(() => setCopied(false), 1800);
  };

  const receiveToken = tokens.find((t) => t.id === receiveTokenId) || tokens[0];
  const receiveAddress = getDemoWalletAddress(receiveToken.id);

  const sendToken =
    ownedTokens.find((t) => t.id === sendTokenId) || ownedTokens[0];
  const sendHolding = holdings.find((h) => h.tokenId === sendToken?.id);
  const sendAmountNum = parseFloat(sendAmount) || 0;

  const fromToken =
    ownedTokens.find((t) => t.id === fromTokenId) || ownedTokens[0];
  const toToken = tokens.find((t) => t.id === toTokenId) || tokens[1] || tokens[0];
  const fromHolding = holdings.find((h) => h.tokenId === fromToken?.id);
  const swapAmountNum = parseFloat(swapAmount) || 0;
  const swapEstimatedOut =
    fromToken && toToken && toToken.price > 0
      ? (swapAmountNum * fromToken.price) / toToken.price
      : 0;

  const buyToken = tokens.find((t) => t.id === buyTokenId) || tokens[0];
  const buyUsdNum = parseFloat(buyUsdAmount) || 0;
  const buyEstimatedQty =
    buyToken && buyToken.price > 0 ? buyUsdNum / buyToken.price : 0;

  const editingToken = editingTokenId
    ? tokens.find((t) => t.id === editingTokenId)
    : undefined;

  const parsedTargetCurrency = parseFloat(targetTotalInput);
  const targetTotalUsdPreview =
    Number.isFinite(parsedTargetCurrency) && parsedTargetCurrency >= 0
      ? parsedTargetCurrency / currencyInfo.rate
      : 0;
  const targetDeltaUsd = targetTotalUsdPreview - totalPortfolioUsd;

  const batchTotalUsdPreview = useMemo(() => {
    return holdings.reduce((acc, h) => {
      const t = tokens.find((tok) => tok.id === h.tokenId);
      if (!t) return acc;
      const q = parseFloat(tokenQtyMap[h.tokenId] ?? String(h.quantity));
      return acc + (Number.isFinite(q) && q >= 0 ? q * t.price : 0);
    }, 0);
  }, [holdings, tokens, tokenQtyMap]);

  return (
    <motion.div
      initial={{opacity: 0, scale: 0.96, y: 12}}
      animate={{opacity: 1, scale: 1, y: 0}}
      exit={{opacity: 0, scale: 0.96, y: 12}}
      transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
      className="relative z-10 w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] shadow-2xl"
    >
      {/* Update Quantity Modal */}
      {editingToken && (
        <div className="p-4 sm:p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
            <div className="flex items-center gap-3">
              <TokenIcon token={editingToken} size="sm" />
              <div>
                <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                  Update {editingToken.name} Balance
                </h3>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  Simulated balance for your wallet portfolio
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleModalClose}
              aria-label="Close modal"
              className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = parseFloat(editQtyValue);
              if (!Number.isFinite(parsed) || parsed < 0) return;
              updateTokenQuantity(editingToken.id, parsed);
              addToast({
                title: `Updated ${editingToken.symbol} balance`,
                description: `Holdings set to ${parsed} ${editingToken.symbol}.`,
                variant: 'success',
              });
              onCloseEditQuantity();
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                Quantity ({editingToken.symbol})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={editQtyValue}
                onChange={(e) => setEditQtyValue(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] font-mono tabular-nums text-base focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                autoFocus
              />
              <p className="mt-2 text-xs text-[#71717A] dark:text-[#A1A1AA] font-mono tabular-nums">
                Estimated Value:{' '}
                {formatFiat(
                  (parseFloat(editQtyValue) || 0) * editingToken.price,
                  preferences.currency
                )}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onCloseEditQuantity}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
              >
                Save Balance
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Portfolio Balance Modal */}
      {!editingToken && activeModal === 'edit-balance' && (
        <div className="flex flex-col max-h-[90dvh]">
          <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#F4F4F5] dark:bg-[#27272A] text-[#111111] dark:text-white flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5] truncate">
                  Portfolio Balance
                </h3>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  Set your total demo balance or adjust individual asset holdings
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 sm:px-6 pt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setBalanceEditMode('total')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                balanceEditMode === 'total'
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                  : 'bg-[#F4F4F5] dark:bg-[#09090B] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
              }`}
            >
              Total Balance
            </button>
            <button
              type="button"
              onClick={() => setBalanceEditMode('tokens')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                balanceEditMode === 'tokens'
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                  : 'bg-[#F4F4F5] dark:bg-[#09090B] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
              }`}
            >
              By Asset ({holdings.length})
            </button>
          </div>

          {holdings.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
                Add at least one token to your wallet before updating balances.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B]"
              >
                Close
              </button>
            </div>
          ) : balanceEditMode === 'total' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!Number.isFinite(parsedTargetCurrency) || parsedTargetCurrency < 0) {
                  addToast({
                    title: 'Enter a valid amount',
                    description: 'Balance must be zero or greater.',
                    variant: 'error',
                  });
                  return;
                }
                setTotalPortfolioUsd(targetTotalUsdPreview);
                onClose();
              }}
              className="p-4 sm:p-6 pt-4 space-y-4 overflow-y-auto"
            >
              <div className="p-4 rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
                <div className="flex items-center justify-between gap-2 text-xs text-[#71717A] dark:text-[#A1A1AA] mb-2">
                  <span>Current Portfolio Value</span>
                  <span className="font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                    {formatFiat(totalPortfolioUsd, preferences.currency)}
                  </span>
                </div>

                <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                  New Target Balance ({preferences.currency})
                </label>
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] focus-within:ring-1 focus-within:ring-[#111111] dark:focus-within:ring-white">
                  <span className="text-lg font-mono font-semibold text-[#111111] dark:text-white shrink-0">
                    {currencyInfo.symbol}
                  </span>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={targetTotalInput}
                    onChange={(e) => setTargetTotalInput(e.target.value)}
                    placeholder="0.00"
                    className="flex-1 min-w-0 bg-transparent text-xl font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5] focus:outline-none"
                    autoFocus
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">
                    Balance Adjustment
                  </span>
                  <span
                    className={
                      targetDeltaUsd >= 0
                        ? 'text-[#111111] dark:text-[#F4F4F5]'
                        : 'text-[#71717A] dark:text-[#A1A1AA]'
                    }
                  >
                    {targetDeltaUsd >= 0 ? '+' : ''}
                    {formatFiat(targetDeltaUsd, preferences.currency)}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-2">
                  Quick Presets
                </p>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {[10000, 50000, 100000, 250000, 1000000].map((usdPreset) => {
                    const converted = usdPreset * currencyInfo.rate;
                    const formattedVal = converted.toFixed(currencyInfo.decimals);
                    const isSelected =
                      Math.abs(targetTotalUsdPreview - usdPreset) < 1;
                    return (
                      <button
                        key={usdPreset}
                        type="button"
                        onClick={() => setTargetTotalInput(formattedVal)}
                        className={`px-2.5 py-2 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors whitespace-nowrap ${
                          isSelected
                            ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                            : 'bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:border-[#111111]/40 dark:hover:border-white/40'
                        }`}
                      >
                        {formatFiat(usdPreset, preferences.currency, {compact: true})}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                Scales your active asset quantities proportionally to match the new total portfolio value.
              </p>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Apply Balance
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsedMap: Record<string, number> = {};
                for (const h of holdings) {
                  const val = parseFloat(tokenQtyMap[h.tokenId] ?? String(h.quantity));
                  parsedMap[h.tokenId] = Number.isFinite(val) && val >= 0 ? val : h.quantity;
                }
                batchUpdateHoldings(parsedMap);
                onClose();
              }}
              className="p-4 sm:p-6 pt-4 flex flex-col gap-4 overflow-hidden"
            >
              <div className="overflow-y-auto max-h-[42vh] divide-y divide-[#E4E4E7] dark:divide-[#27272A] pr-1">
                {holdings.map((h) => {
                  const tok = tokens.find((t) => t.id === h.tokenId);
                  if (!tok) return null;
                  const rawVal = tokenQtyMap[tok.id] ?? String(h.quantity);
                  const qtyNum = parseFloat(rawVal);
                  const rowUsd = (Number.isFinite(qtyNum) && qtyNum >= 0 ? qtyNum : 0) * tok.price;
                  return (
                    <div
                      key={tok.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TokenIcon token={tok} size="sm" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5] truncate">
                            {tok.symbol}
                          </p>
                          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] font-mono tabular-nums">
                            {formatFiat(tok.price, preferences.currency)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <input
                            type="number"
                            step="any"
                            min="0"
                            value={rawVal}
                            onChange={(e) =>
                              setTokenQtyMap((prev) => ({
                                ...prev,
                                [tok.id]: e.target.value,
                              }))
                            }
                            aria-label={`${tok.symbol} quantity`}
                            className="w-28 sm:w-32 px-2.5 py-1.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-right text-sm font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                          />
                          <p className="mt-0.5 text-[11px] font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA]">
                            {formatFiat(rowUsd, preferences.currency)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="p-3 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between text-xs">
                <span className="text-[#71717A] dark:text-[#A1A1AA]">New Total Balance</span>
                <span className="text-sm font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5]">
                  {formatFiat(batchTotalUsdPreview, preferences.currency)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
                >
                  Save All Balances
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Receive Modal */}
      {!editingToken && activeModal === 'receive' && (
        <div className="p-4 sm:p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
            <div>
              <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Deposit / Receive
              </h3>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Demo deposit address · Frontend preview only
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                Select Network Asset
              </label>
              <select
                value={receiveToken.id}
                onChange={(e) => setReceiveTokenId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
              >
                {tokens.map((t) => (
                  <option key={t.id} value={t.id} className="bg-white dark:bg-[#111113]">
                    {t.name} ({t.symbol}) — {t.network}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col items-center py-2">
              <DemoQrMatrix seed={receiveAddress} />
              <p className="mt-3 text-xs text-[#71717A] dark:text-[#A1A1AA]">
                {receiveToken.network} Demo Address
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
              <span className="font-mono text-xs text-[#111111] dark:text-[#F4F4F5] truncate">
                {receiveAddress}
              </span>
              <button
                type="button"
                onClick={() => handleCopyAddress(receiveAddress)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] shrink-0 hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Modal (Demo) */}
      {!editingToken && activeModal === 'send' && (
        <div className="p-4 sm:p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
            <div>
              <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Send / Withdraw (Demo)
              </h3>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Simulates a transfer locally without blockchain execution
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {ownedTokens.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#71717A] dark:text-[#A1A1AA]">
                You have no tokens in your wallet to send.
              </p>
              <button
                type="button"
                onClick={() => setAddTab('catalog')}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B]"
              >
                Add Tokens First
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!sendToken) return;
                const ok = executeDemoSend(
                  sendToken.id,
                  sendAmountNum,
                  sendRecipient.trim() || '0x0000...Demo'
                );
                if (ok) onClose();
              }}
              className="mt-5 space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                  Asset
                </label>
                <select
                  value={sendToken?.id || ''}
                  onChange={(e) => setSendTokenId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                >
                  {ownedTokens.map((t) => {
                    const h = holdings.find((item) => item.tokenId === t.id);
                    return (
                      <option key={t.id} value={t.id} className="bg-white dark:bg-[#111113]">
                        {t.name} ({t.symbol}) — Bal: {h?.quantity ?? 0}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                  Recipient Demo Address
                </label>
                <input
                  type="text"
                  value={sendRecipient}
                  onChange={(e) => setSendRecipient(e.target.value)}
                  placeholder="0x... or domain.eth"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-mono text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]">
                    Amount ({sendToken?.symbol})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSendAmount(String(sendHolding?.quantity ?? 0))
                    }
                    className="text-xs font-medium text-[#111111] dark:text-white hover:underline"
                  >
                    Max: {sendHolding?.quantity ?? 0}
                  </button>
                </div>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={sendAmount}
                  onChange={(e) => setSendAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-base font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                />
                <div className="mt-2 flex items-center justify-between text-xs text-[#71717A] dark:text-[#A1A1AA] font-mono tabular-nums">
                  <span>
                    ≈{' '}
                    {formatFiat(
                      sendAmountNum * (sendToken?.price ?? 0),
                      preferences.currency
                    )}
                  </span>
                  <span>Estimated Demo Fee: {formatFiat(0.85, preferences.currency)}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    sendAmountNum <= 0 ||
                    sendAmountNum > (sendHolding?.quantity ?? 0)
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] disabled:opacity-40 hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Confirm Demo Send
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Swap Modal (Demo) */}
      {!editingToken && activeModal === 'swap' && (
        <div className="p-4 sm:p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
            <div>
              <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Convert / Swap (Demo)
              </h3>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Instant simulated portfolio rebalancing
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {ownedTokens.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#71717A] dark:text-[#A1A1AA]">
              Add at least one token to your wallet before swapping.
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!fromToken || !toToken) return;
                const ok = executeDemoSwap(
                  fromToken.id,
                  toToken.id,
                  swapAmountNum
                );
                if (ok) onClose();
              }}
              className="mt-5 space-y-3"
            >
              <div className="p-4 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
                <div className="flex items-center justify-between text-xs text-[#71717A] dark:text-[#A1A1AA] mb-2">
                  <span>From</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSwapAmount(String(fromHolding?.quantity ?? 0))
                    }
                    className="text-[#111111] dark:text-white hover:underline font-mono tabular-nums"
                  >
                    Available: {fromHolding?.quantity ?? 0} {fromToken?.symbol}
                  </button>
                </div>
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <select
                    value={fromToken?.id || ''}
                    onChange={(e) => setFromTokenId(e.target.value)}
                    className="px-2.5 sm:px-3 py-2 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-medium text-[#111111] dark:text-[#F4F4F5] shrink-0"
                  >
                    {ownedTokens.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.symbol}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={swapAmount}
                    onChange={(e) => setSwapAmount(e.target.value)}
                    className="flex-1 min-w-0 bg-transparent text-right text-lg sm:text-xl font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-center -my-1 relative z-10">
                <button
                  type="button"
                  onClick={() => {
                    if (isTokenInWallet(toToken.id)) {
                      const prevFrom = fromTokenId;
                      setFromTokenId(toTokenId);
                      setToTokenId(prevFrom);
                    }
                  }}
                  aria-label="Flip swap pair"
                  className="p-2 rounded-full bg-white dark:bg-[#27272A] border border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#F4F4F5] hover:text-[#111111] dark:hover:text-white transition-colors"
                >
                  <ArrowDownUp className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]">
                <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-[#71717A] dark:text-[#A1A1AA] mb-2">
                  <span>To (Estimated)</span>
                  <span className="font-mono tabular-nums">
                    1 {fromToken?.symbol} ≈{' '}
                    {fromToken && toToken
                      ? (fromToken.price / toToken.price).toFixed(4)
                      : '0'}{' '}
                    {toToken?.symbol}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <select
                    value={toToken?.id || ''}
                    onChange={(e) => setToTokenId(e.target.value)}
                    className="px-2.5 sm:px-3 py-2 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-medium text-[#111111] dark:text-[#F4F4F5] shrink-0"
                  >
                    {tokens
                      .filter((t) => t.id !== fromToken?.id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.symbol}
                        </option>
                      ))}
                  </select>
                  <div className="flex-1 min-w-0 text-right text-lg sm:text-xl font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] truncate">
                    {swapEstimatedOut.toFixed(4)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#71717A] dark:text-[#A1A1AA] pt-1">
                <span>Slippage Tolerance: 0.5%</span>
                <span className="font-mono tabular-nums">
                  Value:{' '}
                  {formatFiat(
                    swapAmountNum * (fromToken?.price ?? 0),
                    preferences.currency
                  )}
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    swapAmountNum <= 0 ||
                    swapAmountNum > (fromHolding?.quantity ?? 0)
                  }
                  className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] disabled:opacity-40 hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
                >
                  Confirm Conversion
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Buy Modal (Demo) */}
      {!editingToken && activeModal === 'buy' && (
        <div className="p-4 sm:p-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
            <div>
              <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                Buy Crypto (Demo)
              </h3>
              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                Simulated fiat order · No real payment processed
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const ok = executeDemoBuy(
                buyToken.id,
                buyUsdNum,
                paymentMethod
              );
              if (ok) onClose();
            }}
            className="mt-5 space-y-4"
          >
            <div>
              <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                Token to Purchase
              </label>
              <select
                value={buyToken.id}
                onChange={(e) => setBuyTokenId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5]"
              >
                {tokens.map((t) => (
                  <option key={t.id} value={t.id} className="bg-white dark:bg-[#111113]">
                    {t.name} ({t.symbol}) — {formatFiat(t.price, preferences.currency)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                Amount (USD Equivalent)
              </label>
              <input
                type="number"
                step="any"
                min="1"
                value={buyUsdAmount}
                onChange={(e) => setBuyUsdAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-lg font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mt-2">
                <div className="grid grid-cols-4 sm:flex items-center gap-1.5 sm:gap-2">
                  {['100', '250', '500', '1000'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBuyUsdAmount(preset)}
                      className={`px-2.5 sm:px-3 py-1.5 sm:py-1 rounded-md text-xs font-mono tabular-nums text-center transition-colors ${
                        buyUsdAmount === preset
                          ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                          : 'bg-[#F4F4F5] dark:bg-[#09090B] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
                      }`}
                    >
                      ${preset}
                    </button>
                  ))}
                </div>
                {preferences.currency !== 'USD' && (
                  <span className="text-xs font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5]">
                    ≈ {formatFiat(buyUsdNum, preferences.currency)}
                  </span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                Philippine Payment Method (Demo)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {label: 'GCash •••• 8821', logo: '/assets/banks/gcash.svg', bg: 'bg-[#007DFE]'},
                  {label: 'BPI •••• 3904', logo: '/assets/banks/bpi.svg', bg: 'bg-white p-0.5'},
                  {label: 'MariBank •••• 6150', logo: '/assets/banks/maribank.png', bg: 'bg-white p-0.5'},
                  {label: 'Debit Card •••• 4829', logo: null, bg: ''},
                ].map((method) => (
                  <button
                    key={method.label}
                    type="button"
                    onClick={() => setPaymentMethod(method.label)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                      paymentMethod === method.label
                        ? 'border-[#111111] dark:border-white bg-[#F4F4F5] dark:bg-[#27272A] text-[#111111] dark:text-white'
                        : 'border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                    }`}
                  >
                    {method.logo ? (
                      <span
                        className={`w-5 h-5 rounded overflow-hidden flex items-center justify-center shrink-0 ${method.bg}`}
                      >
                        <img
                          src={method.logo}
                          alt={method.label}
                          className="w-full h-full object-contain"
                        />
                      </span>
                    ) : (
                      <CreditCard className="w-4 h-4 shrink-0 text-[#111111] dark:text-white" />
                    )}
                    <span className="truncate">{method.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] flex items-center justify-between text-xs">
              <span className="text-[#71717A] dark:text-[#A1A1AA]">You will receive</span>
              <span className="font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                {buyEstimatedQty.toFixed(4)} {buyToken.symbol}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm font-medium text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={buyUsdNum <= 0}
                className="px-4 py-2 rounded-lg text-sm font-bold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] disabled:opacity-40 hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
              >
                Buy {buyToken.symbol}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Manage Wallet Assets / Import Token Modal */}
      {!editingToken &&
        (activeModal === 'add-asset' || activeModal === 'custom-token') && (
          <div className="flex flex-col max-h-[90dvh]">
            <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-4 border-b border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                  Manage Wallet Assets
                </h3>
                <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                  Add popular tokens or import a new asset
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 sm:px-6 pt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAddTab('catalog')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  addTab === 'catalog'
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
                }`}
              >
                Token Catalog
              </button>
              <button
                type="button"
                onClick={() => setAddTab('import')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  addTab === 'import'
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5]'
                }`}
              >
                Import Token
              </button>
            </div>

            {addTab === 'catalog' ? (
              <div className="p-4 sm:p-6 pt-4 flex flex-col gap-3 overflow-hidden">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#71717A] dark:text-[#A1A1AA] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Search by name or symbol..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B]">
                    {(['all', 'added', 'favorites'] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setCatalogFilter(f)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                          catalogFilter === f
                            ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                            : 'text-[#71717A] dark:text-[#A1A1AA]'
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-y-auto max-h-[46vh] divide-y divide-[#E4E4E7] dark:divide-[#27272A] pr-1">
                  {filteredCatalogTokens.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[#71717A] dark:text-[#A1A1AA]">
                      No matching tokens found. Try importing a token.
                    </div>
                  ) : (
                    filteredCatalogTokens.map((token) => {
                      const added = isTokenInWallet(token.id);
                      const fav = isFavorite(token.id);
                      const pos = token.change24h >= 0;
                      return (
                        <div
                          key={token.id}
                          className="flex items-center justify-between py-2.5 gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <TokenIcon token={token} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5] truncate">
                                {token.name}
                              </p>
                              <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] font-mono tabular-nums">
                                {token.symbol} ·{' '}
                                {formatFiat(token.price, preferences.currency)}{' '}
                                <span
                                  className={
                                    pos
                                      ? 'text-[#111111] dark:text-[#F4F4F5]'
                                      : 'text-[#71717A] dark:text-[#A1A1AA]'
                                  }
                                >
                                  {formatPercent(token.change24h)}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleFavorite(token.id)}
                              aria-label={
                                fav ? `Remove ${token.symbol} from favorites` : `Favorite ${token.symbol}`
                              }
                              className={`p-2 rounded-lg transition-colors ${
                                fav
                                  ? 'text-[#111111] dark:text-white bg-[#E4E4E7] dark:bg-[#27272A]'
                                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]'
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
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#27272A] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#E4E4E7] dark:hover:bg-[#3F3F46] transition-colors whitespace-nowrap"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Remove
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addTokenToWallet(token.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Add
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const priceNum = parseFloat(tokenPriceInput);
                  const qtyNum = parseFloat(tokenQtyInput) || 0;
                  if (!tokenNameInput.trim() || !tokenSymbolInput.trim() || !(priceNum > 0)) {
                    addToast({
                      title: 'Complete required fields',
                      description: 'Enter a valid token name, symbol, and price.',
                      variant: 'error',
                    });
                    return;
                  }
                  const created = createCustomToken({
                    name: tokenNameInput,
                    symbol: tokenSymbolInput,
                    logoUrl: tokenLogoInput,
                    price: priceNum,
                    quantity: qtyNum,
                  });
                  if (created) {
                    setTokenNameInput('');
                    setTokenSymbolInput('');
                    setTokenLogoInput('');
                    setTokenPriceInput('');
                    setTokenQtyInput('');
                    onClose();
                  }
                }}
                className="p-4 sm:p-6 pt-4 space-y-3.5 overflow-y-auto"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1">
                      Token Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={tokenNameInput}
                      onChange={(e) => setTokenNameInput(e.target.value)}
                      placeholder="e.g. Arbitrum"
                      className="w-full px-3 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1">
                      Symbol *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={10}
                      value={tokenSymbolInput}
                      onChange={(e) => setTokenSymbolInput(e.target.value.toUpperCase())}
                      placeholder="e.g. ARB"
                      className="w-full px-3 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-mono uppercase text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1">
                    Token Logo URL (optional)
                  </label>
                  <input
                    type="url"
                    value={tokenLogoInput}
                    onChange={(e) => setTokenLogoInput(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1">
                      Mock Price (USD) *
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0.000001"
                      required
                      value={tokenPriceInput}
                      onChange={(e) => setTokenPriceInput(e.target.value)}
                      placeholder="1.25"
                      className="w-full px-3 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1">
                      Initial Quantity *
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={tokenQtyInput}
                      onChange={(e) => setTokenQtyInput(e.target.value)}
                      placeholder="500"
                      className="w-full px-3 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg text-sm font-medium text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Import & Add Token
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
    </motion.div>
  );
}
