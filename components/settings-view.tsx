'use client';

import React, {useState} from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Layers,
  Moon,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Trash2,
  Wallet,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {CURRENCY_RATES, formatFiat, formatTokenAmount} from '@/lib/crypto-data';
import {CurrencyCode, QuickActionType} from '@/lib/types';
import {PWAInstallButton} from './pwa-install-button';
import {TokenIcon} from './token-icon';

interface SettingsViewProps {
  onOpenModal?: (modal: QuickActionType, tokenId?: string) => void;
  onEditBalance?: (tokenId: string) => void;
}

export function SettingsView({onOpenModal, onEditBalance}: SettingsViewProps) {
  const {
    tokens,
    holdings,
    preferences,
    totalPortfolioUsd,
    updatePreferences,
    updateDashboardSections,
    toggleTokenHidden,
    reorderHoldings,
    removeTokenFromWallet,
    resetWalletDemo,
    addToast,
  } = useWallet();

  const [nameInput, setNameInput] = useState(preferences.walletName);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    updatePreferences({walletName: trimmed});
    addToast({
      title: 'Wallet name updated',
      description: `Display name set to "${trimmed}".`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold text-[#111111] dark:text-[#F4F4F5] tracking-tight">
          Wallet Settings
        </h1>
        <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
          Manage your balance, tokens, interface density, display currency, theme, privacy, and dashboard panels.
        </p>
      </div>

      {/* Balance & Tokens Quick Management */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
              Current Balance
            </p>
            <p className="mt-1 text-2xl sm:text-3xl font-mono tabular-nums font-bold text-[#111111] dark:text-[#F4F4F5] break-all sm:break-normal">
              {formatFiat(totalPortfolioUsd, preferences.currency, {
                hide: preferences.hideAllBalances,
              })}
            </p>
            <p className="mt-1 text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Across {holdings.length} active {holdings.length === 1 ? 'token' : 'tokens'} in your wallet
            </p>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onOpenModal?.('edit-balance')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5" />
              Edit Current Balance
            </button>

            <button
              type="button"
              onClick={() => onOpenModal?.('add-asset')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] text-[#111111] dark:text-[#F4F4F5] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              Edit My Tokens
            </button>

            <button
              type="button"
              onClick={() => onOpenModal?.('custom-token')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-medium border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Import Token
            </button>
          </div>
        </div>
      </section>

      {/* Profile & Identity */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
            Wallet Identity & Currency
          </h2>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Changes apply immediately across all balances and charts.
          </p>
        </div>

        <form onSubmit={handleSaveName} className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
              Wallet Display Name
            </label>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={32}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              className="w-full sm:w-auto px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap shrink-0"
            >
              Save Name
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A] grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
              Display Currency
            </label>
            <select
              value={preferences.currency}
              onChange={(e) =>
                updatePreferences({currency: e.target.value as CurrencyCode})
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#111111] dark:focus:ring-white"
            >
              {(Object.keys(CURRENCY_RATES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code} className="bg-white dark:bg-[#111113]">
                  {CURRENCY_RATES[code].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
              Appearance Theme
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => updatePreferences({theme: 'dark'})}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                  preferences.theme === 'dark'
                    ? 'border-[#111111] bg-[#111111] text-white dark:border-white dark:bg-white dark:text-[#09090B]'
                    : 'border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark Mode
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({theme: 'light'})}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors ${
                  preferences.theme === 'light'
                    ? 'border-[#111111] bg-[#111111] text-white dark:border-white dark:bg-white dark:text-[#09090B]'
                    : 'border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light Mode
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Layout & Dashboard Sections */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
              Layout & Overview Panels
            </h2>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Control row density and which panels appear on Overview.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] w-full sm:w-auto">
            {(['comfortable', 'compact'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => updatePreferences({layout: mode})}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize text-center transition-colors ${
                  preferences.layout === mode
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] font-semibold'
                    : 'text-[#71717A] dark:text-[#A1A1AA]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
          {[
            {
              key: 'showPortfolioChart' as const,
              title: 'Portfolio Performance Chart',
              desc: 'Show historical area chart and timeframe selector on Overview',
            },
            {
              key: 'showQuickActions' as const,
              title: 'Quick Actions Toolbar',
              desc: 'Show Receive, Send, Swap, Buy, and Add Asset buttons',
            },
            {
              key: 'showAssetsPreview' as const,
              title: 'Spot Holdings Table',
              desc: 'Show your holdings summary directly on Overview',
            },
            {
              key: 'showRecentActivity' as const,
              title: 'Recent Activity Feed',
              desc: 'Show latest demo transactions at the bottom of Overview',
            },
          ].map((item) => {
            const enabled = preferences.sections[item.key];
            return (
              <div
                key={item.key}
                className="py-3.5 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    {item.desc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    updateDashboardSections({[item.key]: !enabled})
                  }
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                    enabled
                      ? 'bg-[#111111] dark:bg-white'
                      : 'bg-[#E4E4E7] dark:bg-[#27272A]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full shadow-xs transition-transform ${
                      enabled
                        ? 'translate-x-6 bg-white dark:bg-[#09090B]'
                        : 'translate-x-1 bg-white dark:bg-[#A1A1AA]'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Asset Ordering, Balances & Individual Privacy */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
              My Tokens, Balances & Privacy
            </h2>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              Edit individual token quantities, reorder assets, or mask specific balances.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onOpenModal?.('add-asset')}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-[#111111] text-white dark:bg-white dark:text-[#09090B] text-xs font-semibold hover:bg-[#27272A] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Manage Tokens
            </button>

            <button
              type="button"
              onClick={() =>
                updatePreferences({hideAllBalances: !preferences.hideAllBalances})
              }
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] whitespace-nowrap"
            >
              {preferences.hideAllBalances ? (
                <>
                  <Eye className="w-3.5 h-3.5" /> Reveal All
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> Hide All
                </>
              )}
            </button>
          </div>
        </div>

        {holdings.length === 0 ? (
          <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              No assets added yet.
            </p>
            <button
              type="button"
              onClick={() => onOpenModal?.('add-asset')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111111] text-white dark:bg-white dark:text-[#09090B] text-xs font-semibold w-fit"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Tokens
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
            {holdings.map((h, idx) => {
              const token = tokens.find((t) => t.id === h.tokenId);
              if (!token) return null;
              const hidden = preferences.hideAllBalances || Boolean(h.hidden);
              const valUsd = h.quantity * token.price;
              return (
                <div
                  key={h.tokenId}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <TokenIcon token={token} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5] truncate">
                        {token.name}
                      </p>
                      <p className="text-xs font-mono tabular-nums text-[#71717A] dark:text-[#A1A1AA] truncate">
                        {formatTokenAmount(h.quantity, token.symbol, hidden)} ·{' '}
                        {formatFiat(valUsd, preferences.currency, {hide: hidden})}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0 w-full sm:w-auto pl-11 sm:pl-0">
                    <button
                      type="button"
                      onClick={() => onEditBalance?.(token.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5] dark:bg-[#18181B] text-xs font-medium text-[#111111] dark:text-[#F4F4F5] hover:bg-[#E4E4E7] dark:hover:bg-[#27272A] transition-colors whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      Edit
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => removeTokenFromWallet(token.id)}
                        aria-label={`Remove ${token.symbol}`}
                        title={`Remove ${token.symbol}`}
                        className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleTokenHidden(token.id)}
                        aria-label={
                          h.hidden
                            ? `Show ${token.symbol} balance`
                            : `Hide ${token.symbol} balance`
                        }
                        className={`p-2 rounded-lg transition-colors ${
                          h.hidden
                            ? 'text-[#111111] dark:text-white bg-[#E4E4E7] dark:bg-[#27272A]'
                            : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                        }`}
                      >
                        {h.hidden ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderHoldings(idx, idx - 1)}
                        aria-label={`Move ${token.symbol} up`}
                        className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] disabled:opacity-30"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === holdings.length - 1}
                        onClick={() => reorderHoldings(idx, idx + 1)}
                        aria-label={`Move ${token.symbol} down`}
                        className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-[#F4F4F5] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] disabled:opacity-30"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Mobile App Installation */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
            Install Mobile App
          </h2>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Add Nexus to your phone&apos;s home screen for full-screen standalone mode and offline caching.
          </p>
        </div>
        <div className="w-full sm:w-auto shrink-0">
          <PWAInstallButton />
        </div>
      </section>

      {/* Reset Demo */}
      <section className="rounded-xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
            Reset Demo State
          </h2>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
            Restore default seeded tokens, balances, activity, and settings.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="flex-1 sm:flex-initial px-3 py-2 rounded-lg text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetWalletDemo();
                setConfirmReset(false);
              }}
              className="flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] hover:opacity-90 transition-opacity"
            >
              Confirm Reset
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] text-xs font-medium hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Wallet Data
          </button>
        )}
      </section>
    </div>
  );
}
