'use client';

import React, {useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  Lock,
  Plus,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Wifi,
  X,
} from 'lucide-react';
import {useWallet} from '@/hooks/use-wallet-store';
import {CURRENCY_RATES, formatFiat} from '@/lib/crypto-data';
import {QuickActionType} from '@/lib/types';

export type PhilippineBankBrand = 'gcash' | 'bpi' | 'maribank';

export interface PhilippinePaymentCard {
  id: string;
  brand: PhilippineBankBrand;
  bankName: string;
  cardTier: string;
  cardholderName: string;
  cardNumberFull: string;
  last4: string;
  expiry: string;
  cvv: string;
  network: 'VISA' | 'MASTERCARD';
  balanceUsd: number;
  dailyLimitUsd: number;
  monthlySpentUsd: number;
  status: 'active' | 'inactive';
  isDefault?: boolean;
  isUserAdded?: boolean;
}

const INITIAL_PH_CARDS: PhilippinePaymentCard[] = [
  {
    id: 'ph-card-gcash',
    brand: 'gcash',
    bankName: 'GCash',
    cardTier: 'GCash Visa Platinum',
    cardholderName: 'CARL AGBADA',
    cardNumberFull: '4532 8910 4421 8821',
    last4: '8821',
    expiry: '08/29',
    cvv: '742',
    network: 'VISA',
    balanceUsd: 2538.46, // ~₱148,500.00
    dailyLimitUsd: 5000,
    monthlySpentUsd: 1420,
    status: 'active',
    isDefault: true,
  },
  {
    id: 'ph-card-bpi',
    brand: 'bpi',
    bankName: 'BPI',
    cardTier: 'Bank of the Philippine Islands · Gold Debit',
    cardholderName: 'CARL AGBADA',
    cardNumberFull: '5412 7501 9920 3904',
    last4: '3904',
    expiry: '11/28',
    cvv: '519',
    network: 'MASTERCARD',
    balanceUsd: 5346.15, // ~₱312,750.00
    dailyLimitUsd: 8500,
    monthlySpentUsd: 2190,
    status: 'active',
  },
  {
    id: 'ph-card-maribank',
    brand: 'maribank',
    bankName: 'MariBank',
    cardTier: 'MariBank Digital Platinum',
    cardholderName: 'CARL AGBADA',
    cardNumberFull: '4890 3318 7204 6150',
    last4: '6150',
    expiry: '04/30',
    cvv: '908',
    network: 'VISA',
    balanceUsd: 1524.79, // ~₱89,200.00
    dailyLimitUsd: 4000,
    monthlySpentUsd: 640,
    status: 'active',
  },
];

function MetallicCardChip({tone = 'gold'}: {tone?: 'gold' | 'silver'}) {
  const isGold = tone === 'gold';
  return (
    <div
      className={`w-11 h-8 rounded-md p-1 grid grid-cols-3 grid-rows-3 gap-[2px] border shadow-inner shrink-0 ${
        isGold
          ? 'bg-gradient-to-br from-[#F7E08B] via-[#D4AF37] to-[#9E7B1C] border-[#FBEBA7]/60'
          : 'bg-gradient-to-br from-[#F3F4F6] via-[#CBD5E1] to-[#64748B] border-white/60'
      }`}
      aria-hidden="true"
    >
      <div className="rounded-[1px] border border-black/20 bg-white/15" />
      <div className="rounded-[1px] border border-black/20 bg-black/10" />
      <div className="rounded-[1px] border border-black/20 bg-white/15" />
      <div className="rounded-[1px] border border-black/20 bg-white/10" />
      <div className="rounded-[2px] border border-black/25 bg-white/25" />
      <div className="rounded-[1px] border border-black/20 bg-white/10" />
      <div className="rounded-[1px] border border-black/20 bg-white/15" />
      <div className="rounded-[1px] border border-black/20 bg-black/10" />
      <div className="rounded-[1px] border border-black/20 bg-white/15" />
    </div>
  );
}

function BrandLogoLockup({brand}: {brand: PhilippineBankBrand}) {
  if (brand === 'gcash') {
    return (
      <div className="flex items-center gap-2.5 select-none">
        <div className="w-10 h-10 rounded-xl overflow-hidden shadow-md ring-1 ring-white/30 bg-[#007DFE] shrink-0">
          <img
            src="/assets/banks/gcash.svg"
            alt="GCash"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="leading-none">
          <span className="font-display text-xl font-extrabold tracking-tight text-white">
            GCash
          </span>
          <span className="block text-[9px] font-medium uppercase tracking-[0.16em] text-blue-100/80 mt-0.5">
            G-Xchange Inc.
          </span>
        </div>
      </div>
    );
  }

  if (brand === 'bpi') {
    return (
      <div className="flex items-center gap-2 sm:gap-2.5 select-none min-w-0">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white p-0.5 shadow-md overflow-hidden shrink-0">
          <img
            src="/assets/banks/bpi.svg"
            alt="BPI"
            className="w-full h-full object-contain"
          />
        </div>
        <div className="leading-none min-w-0">
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-wide text-white">
            BPI
          </span>
          <span className="block text-[8px] sm:text-[9px] font-medium uppercase tracking-[0.08em] sm:tracking-[0.12em] text-red-100/85 mt-0.5 truncate">
            Bank of the Philippine Islands
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-10 h-10 rounded-xl bg-white p-0.5 shadow-md overflow-hidden shrink-0">
        <img
          src="/assets/banks/maribank.png"
          alt="MariBank"
          className="w-full h-full object-contain"
        />
      </div>
      <div className="leading-none">
        <span className="font-display text-xl font-extrabold tracking-tight text-white">
          Mari<span className="text-[#FFD6B0]">Bank</span>
        </span>
        <span className="block text-[9px] font-medium uppercase tracking-[0.14em] text-orange-100/80 mt-0.5">
          Digital Banking PH
        </span>
      </div>
    </div>
  );
}

function NetworkMark({network}: {network: 'VISA' | 'MASTERCARD'}) {
  if (network === 'VISA') {
    return (
      <span className="font-display italic font-black text-lg tracking-wider text-white/95 select-none">
        VISA
      </span>
    );
  }
  return (
    <div className="flex items-center select-none" aria-label="Mastercard">
      <span className="w-5 h-5 rounded-full bg-[#EB001B]/90" />
      <span className="w-5 h-5 rounded-full bg-[#F79E1B]/90 -ml-2" />
    </div>
  );
}

function DigitalBankCardVisual({
  card,
  selected,
  revealNumbers,
  currency,
  hideBalances,
  staggerIndex = 0,
  onClick,
}: {
  card: PhilippinePaymentCard;
  selected?: boolean;
  revealNumbers?: boolean;
  currency: 'USD' | 'PHP' | 'EUR' | 'GBP' | 'JPY' | 'BTC';
  hideBalances?: boolean;
  staggerIndex?: number;
  onClick?: () => void;
}) {
  const isInactive = card.status === 'inactive';

  const bgStyles: Record<PhilippineBankBrand, string> = {
    gcash:
      'bg-gradient-to-br from-[#007DFE] via-[#0052CC] to-[#001F5C] border-[#38A1FF]/35',
    bpi: 'bg-gradient-to-br from-[#B11116] via-[#800A0E] to-[#3B0305] border-[#E5484D]/35',
    maribank:
      'bg-gradient-to-br from-[#FF5500] via-[#D93800] to-[#171923] border-[#FF8A4C]/35',
  };

  return (
    <motion.div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      whileHover={onClick ? {y: -4, scale: 1.015, rotateX: 3, rotateY: -3} : undefined}
      whileTap={onClick ? {scale: 0.985} : undefined}
      transition={{type: 'spring', stiffness: 320, damping: 24}}
      style={{transformPerspective: 1000}}
      className={`group relative w-full aspect-[1.586/1] rounded-2xl p-4 sm:p-6 text-white border shadow-xl overflow-hidden select-none outline-none focus:outline-none transition-shadow duration-300 flex flex-col justify-between ${
        bgStyles[card.brand]
      } ${
        selected
          ? 'shadow-2xl opacity-100'
          : 'opacity-90 hover:opacity-100'
      } ${onClick ? 'cursor-pointer' : ''}`}
    >
      {/* Continuous Diagonal Metallic Light Sheen */}
      {!isInactive && (
        <div
          aria-hidden="true"
          style={{animationDelay: `${staggerIndex * 1.8}s`}}
          className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-card-sheen"
        />
      )}

      {/* Decorative Lighting & Authentic Card Mesh Artwork */}
      {card.brand === 'gcash' && (
        <>
          <div className="pointer-events-none absolute -top-20 -right-16 w-60 h-60 rounded-full bg-[#00E5FF]/25 blur-2xl animate-ambient-float" />
          <div className="pointer-events-none absolute -bottom-24 -left-12 w-56 h-56 rounded-full bg-[#0041A8]/50 blur-2xl animate-ambient-float-alt" />
          <div className="pointer-events-none absolute right-4 bottom-6 w-36 h-36 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute right-10 bottom-12 w-24 h-24 rounded-full border border-white/10" />
        </>
      )}

      {card.brand === 'bpi' && (
        <>
          <div className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#D4AF37]/20 blur-2xl animate-ambient-float" />
          <div className="pointer-events-none absolute inset-x-0 top-14 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/35 to-transparent" />
          <div className="pointer-events-none absolute -bottom-20 right-6 w-48 h-48 rounded-full border border-[#D4AF37]/15 animate-ambient-float-alt" />
        </>
      )}

      {card.brand === 'maribank' && (
        <>
          <div className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-[#FFB074]/25 blur-2xl animate-ambient-float" />
          <div className="pointer-events-none absolute -bottom-24 -right-12 w-64 h-64 rounded-full bg-[#0B0E11]/80 blur-xl animate-ambient-float-alt" />
          <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-black/25 to-transparent -skew-x-12" />
        </>
      )}

      {/* Frozen / Inactive Overlay */}
      {isInactive && (
        <div className="absolute inset-0 z-20 bg-[#09090B]/70 backdrop-blur-[2px] flex items-center justify-center">
          <div className="px-3.5 py-1.5 rounded-lg bg-[#111113]/95 border border-[#27272A] flex items-center gap-2 text-xs font-semibold text-[#F4F4F5] shadow-lg">
            <Lock className="w-3.5 h-3.5 text-white" />
            Card Frozen (Inactive)
          </div>
        </div>
      )}

      {/* Top Row: Brand Logo + Balance Pill */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <BrandLogoLockup brand={card.brand} />

        <div className="text-right">
          <span className="block text-[9px] uppercase tracking-wider text-white/70">
            Available
          </span>
          <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-white">
            {formatFiat(card.balanceUsd, currency, {hide: hideBalances})}
          </span>
        </div>
      </div>

      {/* Middle Row: Metallic EMV Chip + Contactless + Number */}
      <div className="relative z-10 my-auto pt-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MetallicCardChip
              tone={card.brand === 'maribank' ? 'silver' : 'gold'}
            />
            <motion.span
              animate={
                isInactive
                  ? undefined
                  : {opacity: [0.55, 1, 0.55], scale: [0.96, 1.06, 0.96]}
              }
              transition={{
                duration: 2.8,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: staggerIndex * 0.6,
              }}
              className="inline-flex"
            >
              <Wifi className="w-4 h-4 text-white/80 rotate-90" />
            </motion.span>
          </div>
          {card.isDefault && (
            <span className="text-[10px] font-medium tracking-wide uppercase px-2 py-0.5 rounded bg-black/25 text-white/90 border border-white/15">
              Primary
            </span>
          )}
        </div>

        <p className="mt-2.5 sm:mt-3 font-mono tabular-nums text-sm sm:text-lg tracking-[0.12em] sm:tracking-[0.18em] font-semibold text-white drop-shadow-xs whitespace-nowrap">
          {revealNumbers
            ? card.cardNumberFull
            : `${card.cardNumberFull.slice(0, 4)} •••• •••• ${card.last4}`}
        </p>
      </div>

      {/* Bottom Row: Cardholder Name, Expiry & Card Network */}
      <div className="relative z-10 flex items-end justify-between gap-3 pt-1">
        <div className="flex items-center gap-5 min-w-0">
          <div className="min-w-0">
            <span className="block text-[8px] uppercase tracking-widest text-white/65">
              Cardholder
            </span>
            <span className="block text-xs font-mono font-semibold tracking-wider text-white truncate">
              {card.cardholderName}
            </span>
          </div>
          <div>
            <span className="block text-[8px] uppercase tracking-widest text-white/65">
              Valid Thru
            </span>
            <span className="block text-xs font-mono tabular-nums font-semibold text-white">
              {card.expiry}
            </span>
          </div>
        </div>

        <NetworkMark network={card.network} />
      </div>
    </motion.div>
  );
}

interface PhilippineCardsSectionProps {
  onOpenModal?: (modal: QuickActionType) => void;
}

export function PhilippineCardsSection({
  onOpenModal,
}: PhilippineCardsSectionProps) {
  const {preferences, updatePreferences, addToast} = useWallet();
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const [cards, setCards] = useState<PhilippinePaymentCard[]>(INITIAL_PH_CARDS);
  const [selectedCardId, setSelectedCardId] = useState<string>(
    INITIAL_PH_CARDS[0].id
  );
  const [inspectingCardId, setInspectingCardId] = useState<string | null>(null);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [revealInModal, setRevealInModal] = useState(false);
  const [copiedCardId, setCopiedCardId] = useState<string | null>(null);

  // Add Card Modal state
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [newBrand, setNewBrand] = useState<PhilippineBankBrand>('gcash');
  const [newHolderName, setNewHolderName] = useState('CARL AGBADA');
  const [newLast4, setNewLast4] = useState('4092');
  const [newBalanceInput, setNewBalanceInput] = useState('50000');

  const selectedCard =
    cards.find((c) => c.id === selectedCardId) || cards[0];
  const inspectingCard = inspectingCardId
    ? cards.find((c) => c.id === inspectingCardId) || null
    : null;

  const totalCardsBalanceUsd = cards.reduce(
    (sum, c) => (c.status === 'active' ? sum + c.balanceUsd : sum),
    0
  );

  const scrollCarousel = (dir: 'left' | 'right') => {
    if (!carouselRef.current) return;
    const offset = dir === 'left' ? -360 : 360;
    carouselRef.current.scrollBy({left: offset, behavior: 'smooth'});
  };

  const handleToggleStatus = (cardId: string) => {
    setCards((prev) =>
      prev.map((c) => {
        if (c.id !== cardId) return c;
        const nextStatus = c.status === 'active' ? 'inactive' : 'active';
        addToast({
          title:
            nextStatus === 'active'
              ? `${c.bankName} card activated`
              : `${c.bankName} card frozen`,
          description:
            nextStatus === 'active'
              ? 'Card is ready for crypto top-ups and settlements.'
              : 'Temporary security lock enabled on this card.',
          variant: 'success',
        });
        return {...c, status: nextStatus};
      })
    );
  };

  const handleSetDefault = (cardId: string) => {
    const target = cards.find((c) => c.id === cardId);
    setCards((prev) =>
      prev.map((c) => ({
        ...c,
        isDefault: c.id === cardId,
      }))
    );
    if (target) {
      addToast({
        title: `${target.bankName} set as primary card`,
        description: `Card ending in •••• ${target.last4} is now your default payment method.`,
        variant: 'success',
      });
    }
  };

  const handleDeleteCard = (cardId: string) => {
    const target = cards.find((c) => c.id === cardId);
    if (!target || !target.isUserAdded) return;
    setCards((prev) => prev.filter((c) => c.id !== cardId));
    if (selectedCardId === cardId) {
      setSelectedCardId(INITIAL_PH_CARDS[0].id);
    }
    setInspectingCardId(null);
    addToast({
      title: `Removed ${target.bankName} card`,
      description: `Card ending in ${target.last4} was unlinked.`,
    });
  };

  const handleCopyCardNumber = (card: PhilippinePaymentCard) => {
    navigator.clipboard?.writeText(card.cardNumberFull).catch(() => {});
    setCopiedCardId(card.id);
    addToast({
      title: `${card.bankName} card number copied`,
      description: 'Fictional demo card number copied to clipboard.',
      variant: 'success',
    });
    setTimeout(() => setCopiedCardId(null), 1800);
  };

  const handleAddCardSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDigits = newLast4.replace(/\D/g, '').slice(-4).padStart(4, '0');
    const cleanHolder = (newHolderName.trim() || 'CARL AGBADA').toUpperCase();
    const rate = CURRENCY_RATES[preferences.currency].rate;
    const rawBal = parseFloat(newBalanceInput);
    const balanceUsd =
      Number.isFinite(rawBal) && rawBal >= 0 ? rawBal / rate : 1000;

    const brandMeta: Record<
      PhilippineBankBrand,
      {bankName: string; cardTier: string; prefix: string; network: 'VISA' | 'MASTERCARD'}
    > = {
      gcash: {
        bankName: 'GCash',
        cardTier: 'GCash Visa Virtual Card',
        prefix: '4532 8944 1029',
        network: 'VISA',
      },
      bpi: {
        bankName: 'BPI',
        cardTier: 'Bank of the Philippine Islands · Debit',
        prefix: '5412 7588 3310',
        network: 'MASTERCARD',
      },
      maribank: {
        bankName: 'MariBank',
        cardTier: 'MariBank Digital Debit',
        prefix: '4890 3391 6402',
        network: 'VISA',
      },
    };

    const meta = brandMeta[newBrand];
    const newCard: PhilippinePaymentCard = {
      id: `ph-card-${Date.now()}`,
      brand: newBrand,
      bankName: meta.bankName,
      cardTier: meta.cardTier,
      cardholderName: cleanHolder,
      cardNumberFull: `${meta.prefix} ${cleanDigits}`,
      last4: cleanDigits,
      expiry: '09/30',
      cvv: String(Math.floor(100 + Math.random() * 899)),
      network: meta.network,
      balanceUsd,
      dailyLimitUsd: 5000,
      monthlySpentUsd: 0,
      status: 'active',
      isUserAdded: true,
    };

    setCards((prev) => [...prev, newCard]);
    setSelectedCardId(newCard.id);
    setAddCardOpen(false);
    addToast({
      title: `Linked ${meta.bankName} card (•••• ${cleanDigits})`,
      description: 'New Philippine digital banking card added to your wallet.',
      variant: 'success',
    });
  };

  return (
    <section className="rounded-2xl border border-[#E4E4E7] dark:border-[#27272A] bg-white dark:bg-[#111113] p-4 sm:p-6 shadow-sm space-y-4 sm:space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-[#111111] dark:text-[#F4F4F5]">
              My Cards & Philippine Payment Methods
            </h2>
            <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5]">
              PH Linked · {cards.length}
            </span>
          </div>
          <p className="text-xs text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
            Instant PHP (₱) & USD ($) settlement with GCash, BPI, and MariBank digital cards
          </p>
        </div>

        {/* Currency Switcher (USD $ / PHP ₱) + Carousel Controls + Add Card */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Quick USD / PHP Currency Pill */}
          <div
            className="inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A]"
            role="group"
            aria-label="Select display currency"
          >
            <button
              type="button"
              onClick={() => updatePreferences({currency: 'USD'})}
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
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
              className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors whitespace-nowrap ${
                preferences.currency === 'PHP'
                  ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B]'
                  : 'text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white'
              }`}
            >
              PHP — ₱
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollCarousel('left')}
              aria-label="Scroll cards left"
              className="p-2 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollCarousel('right')}
              aria-label="Scroll cards right"
              className="p-2 rounded-lg bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA] hover:text-[#111111] dark:hover:text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAddCardOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Card
          </button>
        </div>
      </div>

      {/* Horizontal Card Carousel */}
      <div
        ref={carouselRef}
        className="flex items-stretch gap-3 sm:gap-4 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory"
      >
        {cards.map((card, cardIdx) => (
          <div
            key={card.id}
            className="w-[82vw] max-w-[310px] sm:w-[336px] sm:max-w-none shrink-0 snap-start"
          >
            <DigitalBankCardVisual
              card={card}
              selected={selectedCard.id === card.id}
              currency={preferences.currency}
              hideBalances={preferences.hideAllBalances}
              staggerIndex={cardIdx}
              onClick={() => {
                setSelectedCardId(card.id);
                setInspectingCardId(card.id);
                setRevealInModal(false);
                setIsCardFlipped(false);
              }}
            />
          </div>
        ))}

        {/* Add New Card Interactive Slot */}
        <button
          type="button"
          onClick={() => setAddCardOpen(true)}
          className="w-[70vw] max-w-[250px] sm:w-[270px] sm:max-w-none shrink-0 snap-start aspect-[1.586/1] rounded-2xl border border-dashed border-[#E4E4E7] dark:border-[#27272A] bg-[#F4F4F5]/60 dark:bg-[#09090B]/60 hover:border-[#71717A] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B] transition-all flex flex-col items-center justify-center p-5 text-center group"
        >
          <div className="w-11 h-11 rounded-full bg-white dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] group-hover:border-[#111111] dark:group-hover:border-white flex items-center justify-center text-[#71717A] dark:text-[#A1A1AA] group-hover:text-[#111111] dark:group-hover:text-white transition-colors">
            <Plus className="w-5 h-5" />
          </div>
          <p className="mt-3 text-xs font-semibold text-[#111111] dark:text-[#F4F4F5]">
            Link Philippine Card
          </p>
          <p className="mt-1 text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
            Add GCash, BPI, or MariBank virtual or physical card
          </p>
        </button>
      </div>

      {/* Selected Card Management & Status Bar */}
      {selectedCard && (
        <div className="rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                Selected Payment Method
              </p>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="text-sm font-semibold text-[#111111] dark:text-[#F4F4F5]">
                  {selectedCard.bankName} •••• {selectedCard.last4}
                </span>
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded font-medium border ${
                    selectedCard.status === 'active'
                      ? 'bg-[#111111] text-white dark:bg-white dark:text-[#09090B] border-transparent'
                      : 'bg-transparent text-[#71717A] dark:text-[#A1A1AA] border-[#E4E4E7] dark:border-[#27272A]'
                  }`}
                >
                  {selectedCard.status === 'active' ? 'Active' : 'Frozen'}
                </span>
              </div>
            </div>

            <div className="h-8 w-[1px] bg-[#E4E4E7] dark:bg-[#27272A] hidden sm:block" />

            <div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                Card Available Balance
              </p>
              <p className="mt-0.5 text-sm font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5]">
                {formatFiat(selectedCard.balanceUsd, preferences.currency, {
                  hide: preferences.hideAllBalances,
                })}
              </p>
            </div>

            <div className="h-8 w-[1px] bg-[#E4E4E7] dark:bg-[#27272A] hidden sm:block" />

            <div>
              <p className="text-[11px] text-[#71717A] dark:text-[#A1A1AA]">
                Combined Active Cards Cash
              </p>
              <p className="mt-0.5 text-sm font-mono tabular-nums font-semibold text-[#111111] dark:text-white">
                {formatFiat(totalCardsBalanceUsd, preferences.currency, {
                  hide: preferences.hideAllBalances,
                })}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
            <button
              type="button"
              onClick={() => {
                setInspectingCardId(selectedCard.id);
                setRevealInModal(false);
                setIsCardFlipped(false);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:border-[#71717A] transition-colors whitespace-nowrap"
            >
              <CreditCard className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
              Card Details
            </button>

            <button
              type="button"
              onClick={() => handleToggleStatus(selectedCard.id)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:border-[#71717A] transition-colors whitespace-nowrap"
            >
              {selectedCard.status === 'active' ? (
                <>
                  <Lock className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                  Freeze Card
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                  Unfreeze Card
                </>
              )}
            </button>

            {!selectedCard.isDefault && (
              <button
                type="button"
                onClick={() => handleSetDefault(selectedCard.id)}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 sm:py-2 rounded-lg text-xs font-medium bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:border-[#71717A] transition-colors whitespace-nowrap"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                Set Primary
              </button>
            )}

            {onOpenModal && (
              <button
                type="button"
                onClick={() => onOpenModal('buy')}
                disabled={selectedCard.status === 'inactive'}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7] disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Buy Crypto with {selectedCard.bankName}
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3D Zoom & Flip Card Details Modal */}
      <AnimatePresence>
        {inspectingCard && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              onClick={() => setInspectingCardId(null)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{opacity: 0, scale: 0.72, y: 24}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.78, y: 16}}
              transition={{type: 'spring', stiffness: 260, damping: 22}}
              className="relative z-10 w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] shadow-2xl p-4 sm:p-6 space-y-4 sm:space-y-5"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E4E4E7] dark:border-[#27272A]">
                <div>
                  <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                    {inspectingCard.bankName} Card Details
                  </h3>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    {inspectingCard.cardTier} · Click card to flip
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setIsCardFlipped((f) => !f)}
                    aria-label="Flip card 3D"
                    title="Flip Card"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5] hover:border-[#71717A] transition-colors"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Flip
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectingCardId(null)}
                    aria-label="Close card details"
                    className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 3D Perspective Zoom-In & Interactive Flip Stage */}
              <div
                style={{perspective: 1200}}
                className="w-full"
              >
                <motion.div
                  initial={{scale: 0.45, rotateY: -180, rotateX: 16}}
                  animate={{
                    scale: 1,
                    rotateY: isCardFlipped ? 180 : 0,
                    rotateX: 0,
                  }}
                  exit={{scale: 0.55, rotateY: 90, opacity: 0}}
                  transition={{
                    type: 'spring',
                    stiffness: 200,
                    damping: 20,
                    mass: 0.9,
                  }}
                  onClick={() => setIsCardFlipped((f) => !f)}
                  style={{transformStyle: 'preserve-3d'}}
                  className="relative w-full aspect-[1.586/1] cursor-pointer outline-none select-none"
                >
                  {/* Front Face */}
                  <div
                    style={{backfaceVisibility: 'hidden'}}
                    className="absolute inset-0 w-full h-full"
                  >
                    <DigitalBankCardVisual
                      card={inspectingCard}
                      revealNumbers={revealInModal}
                      currency={preferences.currency}
                      hideBalances={preferences.hideAllBalances}
                    />
                  </div>

                  {/* Back Face */}
                  <div
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                    className={`absolute inset-0 w-full h-full rounded-2xl border shadow-2xl overflow-hidden flex flex-col justify-between text-white ${
                      inspectingCard.brand === 'gcash'
                        ? 'bg-gradient-to-br from-[#0052CC] via-[#003B99] to-[#001F5C] border-[#38A1FF]/35'
                        : inspectingCard.brand === 'bpi'
                        ? 'bg-gradient-to-br from-[#800A0E] via-[#5B0609] to-[#3B0305] border-[#E5484D]/35'
                        : 'bg-gradient-to-br from-[#D93800] via-[#7A2107] to-[#171923] border-[#FF8A4C]/35'
                    }`}
                  >
                    {/* Magnetic Stripe */}
                    <div className="pt-5">
                      <div className="w-full h-10 bg-[#09090B]/95 border-y border-white/10" />
                    </div>

                    {/* Signature & CVV Strip */}
                    <div className="px-5 sm:px-6 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-9 rounded-md bg-white/90 px-3 flex items-center justify-between text-[#111111]">
                          <span className="text-[11px] font-mono italic tracking-wide text-[#52525B] truncate">
                            {inspectingCard.cardholderName}
                          </span>
                          <span className="text-[9px] uppercase tracking-wider text-[#71717A] font-sans">
                            Authorized Signature
                          </span>
                        </div>
                        <div className="w-16 h-9 rounded-md bg-white px-2 flex flex-col items-center justify-center text-[#111111] shrink-0">
                          <span className="text-[8px] uppercase tracking-wider text-[#71717A]">
                            CVV
                          </span>
                          <span className="text-xs font-mono font-bold tabular-nums">
                            {revealInModal ? inspectingCard.cvv : '•••'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] font-mono text-white/80">
                        <span>
                          {revealInModal
                            ? inspectingCard.cardNumberFull
                            : `•••• •••• •••• ${inspectingCard.last4}`}
                        </span>
                        <span>EXP {inspectingCard.expiry}</span>
                      </div>
                    </div>

                    {/* Bottom Bank Metadata & Network Mark */}
                    <div className="px-5 sm:px-6 pb-4 flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-white/90 truncate">
                          {inspectingCard.bankName} · {inspectingCard.cardTier}
                        </p>
                        <p className="text-[9px] text-white/65 truncate">
                          Electronic Use Only · Tap card to flip front
                        </p>
                      </div>
                      <NetworkMark network={inspectingCard.network} />
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Credentials & Security Controls */}
              <div className="p-3.5 rounded-xl bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">
                    Card Number (Demo)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums font-semibold text-[#111111] dark:text-[#F4F4F5]">
                      {revealInModal
                        ? inspectingCard.cardNumberFull
                        : `•••• •••• •••• ${inspectingCard.last4}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRevealInModal((v) => !v)}
                      className="p-1 rounded hover:bg-[#E4E4E7] dark:hover:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA]"
                      title={revealInModal ? 'Mask numbers' : 'Reveal demo numbers'}
                    >
                      {revealInModal ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyCardNumber(inspectingCard)}
                      className="p-1 rounded hover:bg-[#E4E4E7] dark:hover:bg-[#18181B] text-[#71717A] dark:text-[#A1A1AA]"
                      title="Copy card number"
                    >
                      {copiedCardId === inspectingCard.id ? (
                        <Check className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">
                    Expiry / Security Code
                  </span>
                  <span className="font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                    {inspectingCard.expiry} · CVV {revealInModal ? inspectingCard.cvv : '•••'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#71717A] dark:text-[#A1A1AA]">
                    Daily Spending Limit
                  </span>
                  <span className="font-mono tabular-nums font-medium text-[#111111] dark:text-[#F4F4F5]">
                    {formatFiat(inspectingCard.monthlySpentUsd, preferences.currency)} /{' '}
                    {formatFiat(inspectingCard.dailyLimitUsd, preferences.currency)}
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-[#E4E4E7] dark:bg-[#18181B] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#111111] dark:bg-white"
                    style={{
                      width: `${Math.min(
                        100,
                        (inspectingCard.monthlySpentUsd /
                          inspectingCard.dailyLimitUsd) *
                          100
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(inspectingCard.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5]"
                  >
                    {inspectingCard.status === 'active' ? (
                      <>
                        <Lock className="w-3.5 h-3.5 text-[#71717A] dark:text-[#A1A1AA]" />
                        Freeze
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3.5 h-3.5 text-[#111111] dark:text-white" />
                        Unfreeze
                      </>
                    )}
                  </button>
                  {inspectingCard.isUserAdded && (
                    <button
                      type="button"
                      onClick={() => handleDeleteCard(inspectingCard.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-medium bg-[#F4F4F5] dark:bg-[#18181B] border border-[#E4E4E7] dark:border-[#27272A] text-[#111111] dark:text-[#F4F4F5]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setInspectingCardId(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7]"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Philippine Card Modal */}
      <AnimatePresence>
        {addCardOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              onClick={() => setAddCardOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            />
            <motion.div
              initial={{opacity: 0, scale: 0.96, y: 10}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.96, y: 10}}
              className="relative z-10 w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-[#111113] border border-[#E4E4E7] dark:border-[#27272A] shadow-2xl p-4 sm:p-6"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#E4E4E7] dark:border-[#27272A]">
                <div>
                  <h3 className="text-base font-semibold text-[#111111] dark:text-[#F4F4F5]">
                    Link Philippine Banking Card
                  </h3>
                  <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
                    Add a fictional demo GCash, BPI, or MariBank card
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddCardOpen(false)}
                  className="p-2 rounded-lg text-[#71717A] dark:text-[#A1A1AA] hover:bg-[#F4F4F5] dark:hover:bg-[#18181B]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleAddCardSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1.5">
                    Select Philippine Institution
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: 'gcash',
                          label: 'GCash',
                          logo: '/assets/banks/gcash.svg',
                          bg: 'bg-[#007DFE]',
                        },
                        {
                          id: 'bpi',
                          label: 'BPI',
                          logo: '/assets/banks/bpi.svg',
                          bg: 'bg-white',
                        },
                        {
                          id: 'maribank',
                          label: 'MariBank',
                          logo: '/assets/banks/maribank.png',
                          bg: 'bg-white',
                        },
                      ] as const
                    ).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => setNewBrand(b.id)}
                        className={`py-2.5 px-2 sm:px-2.5 rounded-xl border text-xs font-semibold transition-all flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 ${
                          newBrand === b.id
                            ? 'border-[#111111] dark:border-white bg-[#111111]/10 dark:bg-white/10 text-[#111111] dark:text-white'
                            : 'border-[#E4E4E7] dark:border-[#27272A] text-[#71717A] dark:text-[#A1A1AA]'
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-md overflow-hidden flex items-center justify-center shrink-0 p-0.5 ${b.bg}`}
                        >
                          <img
                            src={b.logo}
                            alt={b.label}
                            className="w-full h-full object-contain"
                          />
                        </span>
                        <span>{b.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1">
                    Cardholder Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={26}
                    value={newHolderName}
                    onChange={(e) => setNewHolderName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-mono uppercase text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#71717A]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1">
                      Last 4 Digits (Demo)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      value={newLast4}
                      onChange={(e) => setNewLast4(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#71717A]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#71717A] dark:text-[#A1A1AA] mb-1">
                      Available Balance ({preferences.currency})
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={newBalanceInput}
                      onChange={(e) => setNewBalanceInput(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-lg bg-[#F4F4F5] dark:bg-[#09090B] border border-[#E4E4E7] dark:border-[#27272A] text-sm font-mono tabular-nums text-[#111111] dark:text-[#F4F4F5] focus:outline-none focus:ring-1 focus:ring-[#71717A]"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAddCardOpen(false)}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-[#71717A] dark:text-[#A1A1AA]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#111111] text-white hover:bg-[#27272A] dark:bg-white dark:text-[#09090B] dark:hover:bg-[#E4E4E7]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Link Card
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
