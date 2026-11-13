export type NavSection =
  | 'overview'
  | 'assets'
  | 'explore'
  | 'watchlist'
  | 'activity'
  | 'settings';

export type Timeframe = '1H' | '24H' | '7D' | '1M' | '1Y' | 'ALL';

export type CurrencyCode = 'USD' | 'PHP' | 'EUR' | 'GBP' | 'JPY' | 'BTC';

export type AssetLayout = 'comfortable' | 'compact';

export type ThemeMode = 'dark' | 'light';

export type QuickActionType =
  | 'receive'
  | 'send'
  | 'swap'
  | 'buy'
  | 'add-asset'
  | 'custom-token'
  | 'edit-balance';

export interface PricePoint {
  time: string;
  price: number;
}

export interface CryptoToken {
  id: string;
  name: string;
  symbol: string;
  price: number; // Base price in USD
  change24h: number; // Percentage
  change1h: number;
  change7d: number;
  change1m: number;
  change1y: number;
  marketCap: number; // USD
  volume24h: number; // USD
  high24h: number;
  low24h: number;
  circulatingSupply: string;
  network: string;
  category: string;
  description: string;
  color: string;
  accentColor: string;
  glyph: string;
  logoUrl?: string;
  isCustom?: boolean;
  sparkline: number[];
}

export interface PortfolioHolding {
  tokenId: string;
  quantity: number;
  hidden?: boolean;
}

export type TransactionType = 'receive' | 'send' | 'swap' | 'buy';

export interface TransactionRecord {
  id: string;
  type: TransactionType;
  tokenId: string;
  tokenSymbol: string;
  amount: number;
  usdValueAtTime: number;
  toTokenId?: string;
  toTokenSymbol?: string;
  toAmount?: number;
  counterparty: string;
  txHash: string;
  networkFeeUsd: number;
  timestamp: string;
  status: 'Confirmed' | 'Pending';
}

export interface DashboardSectionsConfig {
  showPortfolioChart: boolean;
  showQuickActions: boolean;
  showAllocation: boolean;
  showAssetsPreview: boolean;
  showRecentActivity: boolean;
}

export interface WalletPreferences {
  walletName: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  layout: AssetLayout;
  hideAllBalances: boolean;
  sections: DashboardSectionsConfig;
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: 'default' | 'success' | 'error';
}
