'use client';

import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion, MotionConfig} from 'motion/react';
import {
  Activity,
  Compass,
  Diamond,
  Layers,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Star,
  Sun,
  X,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {formatFiat} from '@/lib/crypto-data';
import {NavSection, QuickActionType} from '@/lib/types';
import {ActivityView} from '@/components/activity-view';
import {ExploreView} from '@/components/explore-view';
import {MyAssetsView} from '@/components/my-assets-view';
import {OverviewView} from '@/components/overview-view';
import {OfflineIndicator, PWAInstallButton} from '@/components/pwa-install-button';
import {QuickActionModals} from '@/components/quick-action-modals';
import {SettingsView} from '@/components/settings-view';
import {ToastContainer} from '@/components/toast-container';
import {TokenDetailsView} from '@/components/token-details-view';
import {TokenIcon} from '@/components/token-icon';
import {WatchlistView} from '@/components/watchlist-view';

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}[] = [
  {id: 'overview', label: 'Overview', icon: LayoutDashboard},
  {id: 'assets', label: 'My Assets', icon: Layers},
  {id: 'explore', label: 'Explore', icon: Compass},
  {id: 'watchlist', label: 'Watchlist', icon: Star},
  {id: 'activity', label: 'Activity', icon: Activity},
  {id: 'settings', label: 'Settings', icon: Settings},
];

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 h-96 rounded-xl bg-[#E4E4E7] dark:bg-[#141416]" />
        <div className="xl:col-span-4 h-96 rounded-xl bg-[#E4E4E7] dark:bg-[#141416]" />
      </div>
      <div className="h-11 w-full max-w-xl rounded-lg bg-[#E4E4E7] dark:bg-[#141416]" />
      <div className="h-72 rounded-xl bg-[#E4E4E7] dark:bg-[#141416]" />
    </div>
  );
}

export function WalletShell() {
  const {
    isHydrated,
    tokens,
    holdings,
    favorites,
    preferences,
    totalPortfolioUsd,
    updatePreferences,
  } = useWallet();

  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<QuickActionType | null>(null);
  const [modalTokenId, setModalTokenId] = useState<string | null>(null);
  const [editingBalanceTokenId, setEditingBalanceTokenId] = useState<
    string | null
  >(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setGlobalSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return tokens.slice(0, 6);
    return tokens.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.symbol.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [tokens, globalQuery]);

  const handleNavigate = (section: NavSection) => {
    setActiveNav(section);
    setSelectedTokenId(null);
    setMobileMenuOpen(false);
  };

  const handleSelectToken = (tokenId: string) => {
    setSelectedTokenId(tokenId);
    setGlobalSearchOpen(false);
    setGlobalQuery('');
  };

  const handleOpenModal = (modal: QuickActionType, tokenId?: string) => {
    setModalTokenId(tokenId || null);
    setActiveModal(modal);
  };

  const selectedToken = selectedTokenId
    ? tokens.find((t) => t.id === selectedTokenId)
    : null;

  const activeSectionLabel =
    NAV_ITEMS.find((i) => i.id === activeNav)?.label || 'Overview';

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex bg-[#F5F5F5] dark:bg-[#09090B] text-[#111111] dark:text-[#F4F4F5] overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] px-4 py-5 sticky top-0 h-screen">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavigate('overview')}
          className="flex items-center gap-2.5 px-2.5 text-left group"
        >
          <motion.div
            animate={{scale: [1, 1.06, 1], rotate: [0, 3, -3, 0]}}
            transition={{duration: 6, repeat: Infinity, ease: 'easeInOut'}}
            className="w-8 h-8 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-[#09090B] flex items-center justify-center shrink-0"
          >
            <Diamond className="w-4 h-4 fill-current" />
          </motion.div>
          <span className="font-display text-lg font-bold tracking-wider uppercase text-[#111111] dark:text-white whitespace-nowrap">
            NEXUS
          </span>
        </button>

        {/* Wallet Balance Summary */}
        <div className="mt-5 px-3.5 py-3 rounded-xl bg-gradient-to-br from-[#F4F4F5] to-[#E4E4E7]/50 dark:from-[#18181B] dark:to-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA] truncate">
              {preferences.walletName}
            </p>
            <p className="mt-0.5 text-base font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5] truncate">
              {formatFiat(totalPortfolioUsd, preferences.currency, {
                hide: preferences.hideAllBalances,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleOpenModal('add-asset')}
            aria-label="Add asset or balance"
            title="Add"
            className="w-8 h-8 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white hover:bg-[#111111] hover:text-white dark:hover:bg-white dark:hover:text-[#09090B] transition-colors flex items-center justify-center shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="mt-5 flex-1 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id && !selectedTokenId;
            const badgeCount =
              item.id === 'assets'
                ? holdings.length
                : item.id === 'watchlist'
                ? favorites.length
                : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`relative w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'text-white dark:text-[#09090B]'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="sidebarActiveNav"
                    transition={{type: 'spring', stiffness: 420, damping: 32}}
                    className="absolute inset-0 rounded-lg bg-[#111111] dark:bg-white"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badgeCount !== null && (
                  <span
                    className={`relative z-10 text-xs font-mono tabular-nums ${
                      active
                        ? 'text-white/80 dark:text-[#09090B]/70'
                        : 'text-[#71717A] dark:text-[#A1A1AA]'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Linked Philippine Payment Rails */}
        <button
          type="button"
          onClick={() => handleNavigate('assets')}
          className="mb-3 p-3 rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] hover:border-[#71717A] transition-colors text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#71717A] dark:text-[#A1A1AA]">
              Linked PH Cards
            </span>
            <span className="text-[10px] font-mono font-semibold text-[#111111] dark:text-white">
              3 Active
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg overflow-hidden border border-[#E4E4E7] dark:border-[#27272A] bg-[#007DFE] shrink-0">
              <img
                src="/assets/banks/gcash.svg"
                alt="GCash"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="w-7 h-7 rounded-lg overflow-hidden border border-[#E4E4E7] dark:border-[#27272A] bg-white p-0.5 shrink-0">
              <img
                src="/assets/banks/bpi.svg"
                alt="BPI"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="w-7 h-7 rounded-lg overflow-hidden border border-[#E4E4E7] dark:border-[#27272A] bg-white p-0.5 shrink-0">
              <img
                src="/assets/banks/maribank.png"
                alt="MariBank"
                className="w-full h-full object-contain"
              />
            </div>
          </div>
        </button>

        {/* Bottom Primary CTA */}
        <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-2">
          <button
            type="button"
            onClick={() => handleOpenModal('add-asset')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Manage Assets
          </button>
          <PWAInstallButton />
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            />
            <motion.aside
              initial={{x: -280}}
              animate={{x: 0}}
              exit={{x: -280}}
              transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
              className="relative z-10 w-72 max-w-[85vw] bg-white dark:bg-[#111113] h-full p-5 flex flex-col border-r border-[#E4E4E7] dark:border-[#27272A]"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-[#09090B] flex items-center justify-center">
                    <Diamond className="w-4 h-4 fill-current" />
                  </div>
                  <span className="font-display text-lg font-bold tracking-wider uppercase text-[#111111] dark:text-white">
                    NEXUS
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-4 px-3.5 py-3 rounded-xl bg-gradient-to-br from-[#F4F4F5] to-[#E4E4E7]/50 dark:from-[#18181B] dark:to-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#71717A] dark:text-[#A1A1AA] truncate">
                    {preferences.walletName}
                  </p>
                  <p className="mt-0.5 text-base font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5] truncate">
                    {formatFiat(totalPortfolioUsd, preferences.currency, {
                      hide: preferences.hideAllBalances,
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleOpenModal('add-asset');
                  }}
                  aria-label="Add asset or balance"
                  className="w-9 h-9 rounded-lg bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-white flex items-center justify-center shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <nav className="mt-4 flex-1 space-y-1 overflow-y-auto">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id && !selectedTokenId;
                  const badgeCount =
                    item.id === 'assets'
                      ? holdings.length
                      : item.id === 'watchlist'
                      ? favorites.length
                      : null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                        active
                          ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                          : 'text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </span>
                      {badgeCount !== null && (
                        <span
                          className={`text-xs font-mono tabular-nums ${
                            active
                              ? 'text-white/80 dark:text-[#09090B]/70'
                              : 'text-[#71717A] dark:text-[#A1A1AA]'
                          }`}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="pt-4 border-t border-[#E4E4E7] dark:border-[#27272A] space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleOpenModal('add-asset');
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#111111] text-white dark:bg-white dark:text-[#09090B] transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Manage Assets
                </button>
                <PWAInstallButton onAction={() => setMobileMenuOpen(false)} />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-14 px-3 sm:px-6 lg:px-8 border-b border-[#E4E4E7] dark:border-[#27272A] bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 sm:gap-2 text-sm min-w-0">
              <span className="font-medium text-[#71717A] dark:text-[#A1A1AA] truncate">
                {activeSectionLabel}
              </span>
              {selectedToken && (
                <>
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">/</span>
                  <span className="font-semibold text-[#111111] dark:text-[#F4F4F5] truncate">
                    {selectedToken.symbol}
                    <span className="hidden sm:inline">/USDT</span>
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGlobalSearchOpen(true)}
              aria-label="Search tokens"
              className="inline-flex items-center justify-center gap-2 p-2 sm:px-3 sm:py-1.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-xs text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Search tokens...</span>
              <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono rounded bg-white dark:bg-[#09090B] text-[#71717A] dark:text-[#A1A1AA]">
                ⌘K
              </kbd>
            </button>

            {/* Header Currency Selector: USD ($) / PHP (₱) */}
            <div
              className="inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A]"
              role="group"
              aria-label="Header currency selector"
            >
              <button
                type="button"
                onClick={() => updatePreferences({currency: 'USD'})}
                className={`px-2 py-1 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                  preferences.currency === 'USD'
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                <span className="sm:hidden">$</span>
                <span className="hidden sm:inline">USD $</span>
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({currency: 'PHP'})}
                className={`px-2 py-1 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                  preferences.currency === 'PHP'
                    ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                    : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
                }`}
              >
                <span className="sm:hidden">₱</span>
                <span className="hidden sm:inline">PHP ₱</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                updatePreferences({
                  theme: preferences.theme === 'dark' ? 'light' : 'dark',
                })
              }
              aria-label="Toggle color theme"
              title="Switch Dark / Light theme"
              className="p-2 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors"
            >
              {preferences.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleOpenModal('add-asset')}
              aria-label="Add asset"
              title="Add Asset"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto min-w-0">
          {!isHydrated ? (
            <DashboardSkeleton />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedTokenId ? `token-${selectedTokenId}` : activeNav}
                initial={{opacity: 0, y: 6}}
                animate={{opacity: 1, y: 0}}
                exit={{opacity: 0, y: -4}}
                transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
              >
                {selectedTokenId ? (
                  <TokenDetailsView
                    tokenId={selectedTokenId}
                    backLabel={activeSectionLabel}
                    onBack={() => setSelectedTokenId(null)}
                    onOpenModal={handleOpenModal}
                    onEditBalance={(id) => setEditingBalanceTokenId(id)}
                  />
                ) : activeNav === 'overview' ? (
                  <OverviewView
                    onSelectToken={handleSelectToken}
                    onOpenModal={handleOpenModal}
                    onEditBalance={(id) => setEditingBalanceTokenId(id)}
                    onNavigate={handleNavigate}
                  />
                ) : activeNav === 'assets' ? (
                  <MyAssetsView
                    onSelectToken={handleSelectToken}
                    onEditBalance={(id) => setEditingBalanceTokenId(id)}
                    onOpenModal={handleOpenModal}
                  />
                ) : activeNav === 'explore' ? (
                  <ExploreView
                    onSelectToken={handleSelectToken}
                    onOpenModal={handleOpenModal}
                  />
                ) : activeNav === 'watchlist' ? (
                  <WatchlistView
                    onSelectToken={handleSelectToken}
                    onNavigate={handleNavigate}
                  />
                ) : activeNav === 'activity' ? (
                  <ActivityView onSelectToken={handleSelectToken} />
                ) : (
                  <SettingsView
                    onOpenModal={handleOpenModal}
                    onEditBalance={(id) => setEditingBalanceTokenId(id)}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 min-h-[60px] pb-[env(safe-area-inset-bottom)] px-1 bg-white/95 dark:bg-[#111113]/95 backdrop-blur-md border-t border-[#E4E4E7] dark:border-[#27272A] grid grid-cols-5 items-center"
      >
        {[
          NAV_ITEMS[0], // Overview
          NAV_ITEMS[1], // My Assets
          NAV_ITEMS[2], // Explore
          NAV_ITEMS[4], // Activity
          NAV_ITEMS[5], // Settings
        ].map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id && !selectedTokenId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-lg text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#111111] dark:text-white font-semibold'
                  : 'text-[#71717A] dark:text-[#A1A1AA]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full">{item.label.split(' ').pop()}</span>
            </button>
          );
        })}
      </nav>

      {/* Global Search Palette */}
      <AnimatePresence>
        {globalSearchOpen && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              onClick={() => setGlobalSearchOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            />
            <motion.div
              initial={{opacity: 0, scale: 0.97, y: -8}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.97, y: -8}}
              transition={{duration: 0.16, ease: [0.16, 1, 0.3, 1]}}
              className="relative z-10 w-full max-w-lg rounded-xl bg-white dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E4E4E7] dark:border-[#27272A]">
                <Search className="w-4 h-4 text-[#71717A] dark:text-[#A1A1AA] shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="Jump to any market pair (ETH, SOL, HYPE, ZEC...)"
                  className="flex-1 bg-transparent text-sm text-[#111111] dark:text-[#F4F4F5] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setGlobalSearchOpen(false)}
                  aria-label="Close search"
                  className="p-1 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E4E4E7] dark:divide-[#27272A]">
                {searchResults.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    No tokens found for &ldquo;{globalQuery}&rdquo;
                  </div>
                ) : (
                  searchResults.map((token) => (
                    <button
                      key={token.id}
                      type="button"
                      onClick={() => handleSelectToken(token.id)}
                      className="w-full px-4 py-2.5 flex items-center justify-between hover:bg-[#F4F4F5] dark:hover:bg-[#27272A]/60 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <TokenIcon token={token} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-[#111111] dark:text-[#F4F4F5]">
                            {token.name}
                          </p>
                          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] font-mono">
                            {token.symbol}/USDT · {token.category}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-medium text-[#111111] dark:text-[#F4F4F5]">
                        {formatFiat(token.price, preferences.currency)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modals & Toasts */}
      <QuickActionModals
        activeModal={activeModal}
        initialTokenId={modalTokenId}
        editingTokenId={editingBalanceTokenId}
        onClose={() => {
          setActiveModal(null);
          setModalTokenId(null);
        }}
        onCloseEditQuantity={() => setEditingBalanceTokenId(null)}
      />

      <ToastContainer />
      <OfflineIndicator />
    </div>
    </MotionConfig>
  );
}
