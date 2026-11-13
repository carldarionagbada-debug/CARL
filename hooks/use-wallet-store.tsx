'use client';

import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {
  DEFAULT_FAVORITES,
  DEFAULT_HOLDINGS,
  DEFAULT_PREFERENCES,
  DEFAULT_TRANSACTIONS,
  INITIAL_CRYPTO_CATALOG,
} from '@/lib/crypto-data';
import {
  CryptoToken,
  PortfolioHolding,
  ToastMessage,
  TransactionRecord,
  WalletPreferences,
} from '@/lib/types';

const STORAGE_KEY = 'nexus_wallet_state_v1';

interface PersistedWalletState {
  catalog: CryptoToken[];
  holdings: PortfolioHolding[];
  favorites: string[];
  transactions: TransactionRecord[];
  preferences: WalletPreferences;
}

interface WalletContextValue {
  isHydrated: boolean;
  tokens: CryptoToken[];
  holdings: PortfolioHolding[];
  favorites: string[];
  transactions: TransactionRecord[];
  preferences: WalletPreferences;
  toasts: ToastMessage[];
  totalPortfolioUsd: number;
  portfolioChange24hPct: number;
  portfolioChange24hUsd: number;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  isTokenInWallet: (tokenId: string) => boolean;
  isFavorite: (tokenId: string) => boolean;
  getHolding: (tokenId: string) => PortfolioHolding | undefined;
  addTokenToWallet: (tokenId: string, quantity?: number) => void;
  removeTokenFromWallet: (tokenId: string) => void;
  updateTokenQuantity: (tokenId: string, quantity: number) => void;
  setTotalPortfolioUsd: (targetUsd: number) => void;
  batchUpdateHoldings: (quantities: Record<string, number>) => void;
  toggleTokenHidden: (tokenId: string) => void;
  reorderHoldings: (fromIndex: number, toIndex: number) => void;
  toggleFavorite: (tokenId: string) => void;
  createCustomToken: (input: {
    name: string;
    symbol: string;
    logoUrl?: string;
    price: number;
    quantity: number;
  }) => CryptoToken | null;
  executeDemoSend: (tokenId: string, amount: number, recipient: string) => boolean;
  executeDemoSwap: (fromTokenId: string, toTokenId: string, fromAmount: number) => boolean;
  executeDemoBuy: (tokenId: string, usdAmount: number, paymentMethod: string) => boolean;
  updatePreferences: (patch: Partial<WalletPreferences>) => void;
  updateDashboardSections: (patch: Partial<WalletPreferences['sections']>) => void;
  resetWalletDemo: () => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function makeTxHash(): string {
  const chars = '0123456789abcdef';
  let hash = '0x';
  for (let i = 0; i < 40; i++) {
    hash += chars[Math.floor(Math.random() * chars.length)];
  }
  return hash;
}

export function WalletProvider({children}: {children: React.ReactNode}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [tokens, setTokens] = useState<CryptoToken[]>(INITIAL_CRYPTO_CATALOG);
  const [holdings, setHoldings] = useState<PortfolioHolding[]>(DEFAULT_HOLDINGS);
  const [favorites, setFavorites] = useState<string[]>(DEFAULT_FAVORITES);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(DEFAULT_TRANSACTIONS);
  const [preferences, setPreferences] = useState<WalletPreferences>(DEFAULT_PREFERENCES);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Load persisted state from localStorage on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: Partial<PersistedWalletState> = JSON.parse(raw);
          if (Array.isArray(parsed.catalog) && parsed.catalog.length > 0) {
            const customTokens = parsed.catalog.filter((t) => t.isCustom);
            setTokens([...INITIAL_CRYPTO_CATALOG, ...customTokens]);
          }
          if (Array.isArray(parsed.holdings)) setHoldings(parsed.holdings);
          if (Array.isArray(parsed.favorites)) setFavorites(parsed.favorites);
          if (Array.isArray(parsed.transactions))
            setTransactions(parsed.transactions);
          if (parsed.preferences) {
            setPreferences({
              ...DEFAULT_PREFERENCES,
              ...parsed.preferences,
              sections: {
                ...DEFAULT_PREFERENCES.sections,
                ...(parsed.preferences.sections || {}),
              },
            });
          }
        }
      } catch {
        // Fallback to defaults silently if storage is unavailable
      } finally {
        setIsHydrated(true);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  // Persist changes to localStorage
  useEffect(() => {
    if (!isHydrated) return;
    try {
      const payload: PersistedWalletState = {
        catalog: tokens.filter((t) => t.isCustom),
        holdings,
        favorites,
        transactions,
        preferences,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [isHydrated, tokens, holdings, favorites, transactions, preferences]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), {...toast, id}]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const isTokenInWallet = useCallback(
    (tokenId: string) => holdings.some((h) => h.tokenId === tokenId),
    [holdings]
  );

  const isFavorite = useCallback(
    (tokenId: string) => favorites.includes(tokenId),
    [favorites]
  );

  const getHolding = useCallback(
    (tokenId: string) => holdings.find((h) => h.tokenId === tokenId),
    [holdings]
  );

  const addTokenToWallet = useCallback(
    (tokenId: string, quantity?: number) => {
      const token = tokens.find((t) => t.id === tokenId);
      if (!token) return;

      // Prevent duplicate assets
      if (holdings.some((h) => h.tokenId === tokenId)) {
        addToast({
          title: `${token.symbol} is already in your wallet`,
          description: 'Manage its quantity from My Assets.',
        });
        return;
      }

      const defaultQty =
        quantity !== undefined
          ? quantity
          : token.price >= 1000
          ? 0.5
          : token.price >= 100
          ? 5
          : token.price >= 1
          ? 100
          : token.price >= 0.01
          ? 1500
          : 5000000;

      setHoldings((prev) => [...prev, {tokenId, quantity: defaultQty}]);
      addToast({
        title: `Added ${token.name} (${token.symbol})`,
        description: 'Token added to your personalized portfolio.',
        variant: 'success',
      });
    },
    [tokens, holdings, addToast]
  );

  const removeTokenFromWallet = useCallback(
    (tokenId: string) => {
      const token = tokens.find((t) => t.id === tokenId);
      setHoldings((prev) => prev.filter((h) => h.tokenId !== tokenId));
      if (token) {
        addToast({
          title: `Removed ${token.symbol}`,
          description: `${token.name} was removed from your portfolio.`,
        });
      }
    },
    [tokens, addToast]
  );

  const updateTokenQuantity = useCallback(
    (tokenId: string, quantity: number) => {
      const sanitized = Math.max(0, Number.isFinite(quantity) ? quantity : 0);
      setHoldings((prev) =>
        prev.map((h) => (h.tokenId === tokenId ? {...h, quantity: sanitized} : h))
      );
    },
    []
  );

  const setTotalPortfolioUsd = useCallback(
    (targetUsd: number) => {
      const sanitizedTarget = Math.max(0, Number.isFinite(targetUsd) ? targetUsd : 0);
      setHoldings((prev) => {
        if (prev.length === 0) return prev;
        let currentTotal = 0;
        for (const h of prev) {
          const t = tokens.find((tok) => tok.id === h.tokenId);
          if (t) currentTotal += h.quantity * t.price;
        }
        if (currentTotal <= 0) {
          const perTokenUsd = sanitizedTarget / prev.length;
          return prev.map((h) => {
            const t = tokens.find((tok) => tok.id === h.tokenId);
            const qty = t && t.price > 0 ? Number((perTokenUsd / t.price).toFixed(6)) : 0;
            return {...h, quantity: qty};
          });
        }
        const ratio = sanitizedTarget / currentTotal;
        return prev.map((h) => ({
          ...h,
          quantity: Number((h.quantity * ratio).toFixed(6)),
        }));
      });
      addToast({
        title: 'Portfolio balance updated',
        description: 'Your holdings have been scaled to match your new target balance.',
        variant: 'success',
      });
    },
    [tokens, addToast]
  );

  const batchUpdateHoldings = useCallback(
    (quantities: Record<string, number>) => {
      setHoldings((prev) =>
        prev.map((h) => {
          if (quantities[h.tokenId] === undefined) return h;
          const q = Math.max(0, Number.isFinite(quantities[h.tokenId]) ? quantities[h.tokenId] : 0);
          return {...h, quantity: q};
        })
      );
      addToast({
        title: 'Balances saved',
        description: 'Updated token quantities in your wallet.',
        variant: 'success',
      });
    },
    [addToast]
  );

  const toggleTokenHidden = useCallback((tokenId: string) => {
    setHoldings((prev) =>
      prev.map((h) => (h.tokenId === tokenId ? {...h, hidden: !h.hidden} : h))
    );
  }, []);

  const reorderHoldings = useCallback((fromIndex: number, toIndex: number) => {
    setHoldings((prev) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= prev.length ||
        toIndex >= prev.length
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const toggleFavorite = useCallback(
    (tokenId: string) => {
      const token = tokens.find((t) => t.id === tokenId);
      const exists = favorites.includes(tokenId);
      setFavorites((prev) =>
        exists ? prev.filter((id) => id !== tokenId) : [...prev, tokenId]
      );
      if (token) {
        addToast({
          title: exists
            ? `Removed ${token.symbol} from Watchlist`
            : `Saved ${token.symbol} to Watchlist`,
        });
      }
    },
    [favorites, tokens, addToast]
  );

  const createCustomToken = useCallback(
    (input: {
      name: string;
      symbol: string;
      logoUrl?: string;
      price: number;
      quantity: number;
    }): CryptoToken | null => {
      const cleanSymbol = input.symbol.trim().toUpperCase();
      const cleanName = input.name.trim();
      if (!cleanSymbol || !cleanName || input.price <= 0) return null;

      // Prevent duplicate symbol/id
      const duplicate = tokens.find(
        (t) =>
          t.symbol.toUpperCase() === cleanSymbol ||
          t.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        addToast({
          title: `${cleanSymbol} already exists`,
          description: 'Duplicate tokens are not allowed. Search for it in Explore.',
          variant: 'error',
        });
        return null;
      }

      const palette = [
        '#5B6CFF',
        '#10B981',
        '#F59E0B',
        '#EC4899',
        '#06B6D4',
        '#8B5CF6',
      ];
      const color = palette[tokens.length % palette.length];
      const id = `custom-${cleanSymbol.toLowerCase()}-${Date.now()}`;
      const price = Number(input.price);
      const sparkline = Array.from({length: 24}, (_, i) =>
        Number((price * (0.96 + (i / 23) * 0.04 + (Math.sin(i) * 0.01))).toPrecision(5))
      );

      const newToken: CryptoToken = {
        id,
        name: cleanName,
        symbol: cleanSymbol,
        price,
        change1h: 0.35,
        change24h: 2.15,
        change7d: 5.4,
        change1m: 12.1,
        change1y: 42.0,
        marketCap: price * 10_000_000,
        volume24h: price * 450_000,
        high24h: price * 1.04,
        low24h: price * 0.96,
        circulatingSupply: `10.0M ${cleanSymbol}`,
        network: 'Imported Asset',
        category: 'Imported',
        description: `User-added token (${cleanName} · ${cleanSymbol}) tracked in your Nexus wallet.`,
        color,
        accentColor: color,
        glyph: cleanSymbol.slice(0, 2),
        logoUrl: input.logoUrl?.trim() || undefined,
        isCustom: true,
        sparkline,
      };

      setTokens((prev) => [...prev, newToken]);
      setHoldings((prev) => [
        ...prev,
        {tokenId: newToken.id, quantity: Math.max(0, input.quantity)},
      ]);

      addToast({
        title: `Imported ${cleanName} (${cleanSymbol})`,
        description: 'Token added to your portfolio.',
        variant: 'success',
      });
      return newToken;
    },
    [tokens, addToast]
  );

  const executeDemoSend = useCallback(
    (tokenId: string, amount: number, recipient: string): boolean => {
      const token = tokens.find((t) => t.id === tokenId);
      const holding = holdings.find((h) => h.tokenId === tokenId);
      if (!token || !holding || amount <= 0 || amount > holding.quantity) {
        addToast({
          title: 'Invalid transfer amount',
          description: 'Check your available token balance.',
          variant: 'error',
        });
        return false;
      }

      setHoldings((prev) =>
        prev.map((h) =>
          h.tokenId === tokenId
            ? {...h, quantity: Number((h.quantity - amount).toFixed(8))}
            : h
        )
      );

      const record: TransactionRecord = {
        id: `tx-${Date.now()}`,
        type: 'send',
        tokenId: token.id,
        tokenSymbol: token.symbol,
        amount,
        usdValueAtTime: amount * token.price,
        counterparty:
          recipient.length > 14
            ? `${recipient.slice(0, 6)}...${recipient.slice(-4)}`
            : recipient,
        txHash: makeTxHash(),
        networkFeeUsd: 0.85,
        timestamp: new Date().toISOString(),
        status: 'Confirmed',
      };

      setTransactions((prev) => [record, ...prev]);
      addToast({
        title: `Demo send completed`,
        description: `Sent ${amount} ${token.symbol} in demo mode.`,
        variant: 'success',
      });
      return true;
    },
    [tokens, holdings, addToast]
  );

  const executeDemoSwap = useCallback(
    (fromTokenId: string, toTokenId: string, fromAmount: number): boolean => {
      if (fromTokenId === toTokenId) return false;
      const fromToken = tokens.find((t) => t.id === fromTokenId);
      const toToken = tokens.find((t) => t.id === toTokenId);
      const fromHolding = holdings.find((h) => h.tokenId === fromTokenId);

      if (
        !fromToken ||
        !toToken ||
        !fromHolding ||
        fromAmount <= 0 ||
        fromAmount > fromHolding.quantity
      ) {
        addToast({
          title: 'Swap failed',
          description: 'Insufficient balance for demo swap.',
          variant: 'error',
        });
        return false;
      }

      const usdValue = fromAmount * fromToken.price;
      const toAmount = Number((usdValue / toToken.price).toFixed(6));

      setHoldings((prev) => {
        const updated = prev.map((h) =>
          h.tokenId === fromTokenId
            ? {...h, quantity: Number((h.quantity - fromAmount).toFixed(8))}
            : h
        );
        const targetExists = updated.some((h) => h.tokenId === toTokenId);
        if (targetExists) {
          return updated.map((h) =>
            h.tokenId === toTokenId
              ? {...h, quantity: Number((h.quantity + toAmount).toFixed(8))}
              : h
          );
        }
        return [...updated, {tokenId: toTokenId, quantity: toAmount}];
      });

      const record: TransactionRecord = {
        id: `tx-${Date.now()}`,
        type: 'swap',
        tokenId: fromToken.id,
        tokenSymbol: fromToken.symbol,
        amount: fromAmount,
        usdValueAtTime: usdValue,
        toTokenId: toToken.id,
        toTokenSymbol: toToken.symbol,
        toAmount,
        counterparty: 'Nexus Swap Router (Demo)',
        txHash: makeTxHash(),
        networkFeeUsd: 0.45,
        timestamp: new Date().toISOString(),
        status: 'Confirmed',
      };

      setTransactions((prev) => [record, ...prev]);
      addToast({
        title: `Swapped ${fromToken.symbol} to ${toToken.symbol}`,
        description: `Demo swap of ${fromAmount} ${fromToken.symbol} → ${toAmount} ${toToken.symbol}.`,
        variant: 'success',
      });
      return true;
    },
    [tokens, holdings, addToast]
  );

  const executeDemoBuy = useCallback(
    (tokenId: string, usdAmount: number, paymentMethod: string): boolean => {
      const token = tokens.find((t) => t.id === tokenId);
      if (!token || usdAmount <= 0) return false;

      const qty = Number((usdAmount / token.price).toFixed(6));

      setHoldings((prev) => {
        const exists = prev.some((h) => h.tokenId === tokenId);
        if (exists) {
          return prev.map((h) =>
            h.tokenId === tokenId
              ? {...h, quantity: Number((h.quantity + qty).toFixed(8))}
              : h
          );
        }
        return [...prev, {tokenId, quantity: qty}];
      });

      const record: TransactionRecord = {
        id: `tx-${Date.now()}`,
        type: 'buy',
        tokenId: token.id,
        tokenSymbol: token.symbol,
        amount: qty,
        usdValueAtTime: usdAmount,
        counterparty: `${paymentMethod} (Demo)`,
        txHash: makeTxHash(),
        networkFeeUsd: 0.0,
        timestamp: new Date().toISOString(),
        status: 'Confirmed',
      };

      setTransactions((prev) => [record, ...prev]);
      addToast({
        title: `Purchased ${qty} ${token.symbol}`,
        description: `Demo order filled via ${paymentMethod}.`,
        variant: 'success',
      });
      return true;
    },
    [tokens, addToast]
  );

  const updatePreferences = useCallback((patch: Partial<WalletPreferences>) => {
    setPreferences((prev) => ({...prev, ...patch}));
  }, []);

  const updateDashboardSections = useCallback(
    (patch: Partial<WalletPreferences['sections']>) => {
      setPreferences((prev) => ({
        ...prev,
        sections: {...prev.sections, ...patch},
      }));
    },
    []
  );

  const resetWalletDemo = useCallback(() => {
    setTokens(INITIAL_CRYPTO_CATALOG);
    setHoldings(DEFAULT_HOLDINGS);
    setFavorites(DEFAULT_FAVORITES);
    setTransactions(DEFAULT_TRANSACTIONS);
    setPreferences(DEFAULT_PREFERENCES);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    addToast({
      title: 'Wallet reset to defaults',
      description: 'Restored initial demo tokens and settings.',
    });
  }, [addToast]);

  const {totalPortfolioUsd, portfolioChange24hUsd, portfolioChange24hPct} =
    useMemo(() => {
      let currentTotal = 0;
      let prevTotal = 0;

      for (const h of holdings) {
        const token = tokens.find((t) => t.id === h.tokenId);
        if (!token) continue;
        const val = h.quantity * token.price;
        const prevPrice = token.price / (1 + token.change24h / 100);
        currentTotal += val;
        prevTotal += h.quantity * prevPrice;
      }

      const diffUsd = currentTotal - prevTotal;
      const pct = prevTotal > 0 ? (diffUsd / prevTotal) * 100 : 0;

      return {
        totalPortfolioUsd: currentTotal,
        portfolioChange24hUsd: diffUsd,
        portfolioChange24hPct: pct,
      };
    }, [holdings, tokens]);

  const value: WalletContextValue = {
    isHydrated,
    tokens,
    holdings,
    favorites,
    transactions,
    preferences,
    toasts,
    totalPortfolioUsd,
    portfolioChange24hUsd,
    portfolioChange24hPct,
    addToast,
    dismissToast,
    isTokenInWallet,
    isFavorite,
    getHolding,
    addTokenToWallet,
    removeTokenFromWallet,
    updateTokenQuantity,
    setTotalPortfolioUsd,
    batchUpdateHoldings,
    toggleTokenHidden,
    reorderHoldings,
    toggleFavorite,
    createCustomToken,
    executeDemoSend,
    executeDemoSwap,
    executeDemoBuy,
    updatePreferences,
    updateDashboardSections,
    resetWalletDemo,
  };

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return ctx;
}
