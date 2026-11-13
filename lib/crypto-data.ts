import {
  CryptoToken,
  CurrencyCode,
  PortfolioHolding,
  PricePoint,
  Timeframe,
  TransactionRecord,
  WalletPreferences,
} from './types';

export const CURRENCY_RATES: Record<
  CurrencyCode,
  {symbol: string; rate: number; label: string; decimals: number}
> = {
  USD: {symbol: '$', rate: 1, label: 'US Dollar (USD — $)', decimals: 2},
  PHP: {symbol: '₱', rate: 58.5, label: 'Philippine Peso (PHP — ₱)', decimals: 2},
  EUR: {symbol: '€', rate: 0.92, label: 'Euro (EUR — €)', decimals: 2},
  GBP: {symbol: '£', rate: 0.79, label: 'British Pound (GBP — £)', decimals: 2},
  JPY: {symbol: '¥', rate: 153.4, label: 'Japanese Yen (JPY — ¥)', decimals: 0},
  BTC: {symbol: '₿', rate: 0.0000109, label: 'Bitcoin (BTC — ₿)', decimals: 6},
};

export function formatFiat(
  usdValue: number,
  currency: CurrencyCode = 'USD',
  options?: {compact?: boolean; hide?: boolean; precision?: number}
): string {
  if (options?.hide) {
    return `${CURRENCY_RATES[currency].symbol}••••••`;
  }

  const info = CURRENCY_RATES[currency];
  const converted = usdValue * info.rate;

  if (options?.compact) {
    if (currency === 'BTC') {
      return `${info.symbol}${converted.toFixed(4)}`;
    }
    const abs = Math.abs(converted);
    const sign = converted < 0 ? '-' : '';
    if (abs >= 1_000_000_000_000) {
      return `${sign}${info.symbol}${(abs / 1_000_000_000_000).toFixed(2)}T`;
    }
    if (abs >= 1_000_000_000) {
      return `${sign}${info.symbol}${(abs / 1_000_000_000).toFixed(2)}B`;
    }
    if (abs >= 1_000_000) {
      return `${sign}${info.symbol}${(abs / 1_000_000).toFixed(2)}M`;
    }
    if (abs >= 1_000) {
      return `${sign}${info.symbol}${(abs / 1_000).toFixed(1)}K`;
    }
  }

  if (currency === 'BTC') {
    return `${info.symbol}${converted.toFixed(options?.precision ?? 5)}`;
  }

  const abs = Math.abs(converted);
  let decimals = info.decimals;
  if (options?.precision !== undefined) {
    decimals = options.precision;
  } else if (abs > 0 && abs < 0.01) {
    decimals = 6;
  } else if (abs > 0 && abs < 1) {
    decimals = 4;
  }

  if (currency === 'PHP') {
    const sign = converted < 0 ? '-' : '';
    const formattedNum = new Intl.NumberFormat('en-PH', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(abs);
    return `${sign}₱${formattedNum}`;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency === 'JPY' ? 'JPY' : currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(converted);
}

export function formatTokenAmount(
  amount: number,
  symbol: string,
  hide?: boolean
): string {
  if (hide) return `•••• ${symbol}`;
  if (amount === 0) return `0 ${symbol}`;
  if (amount >= 100000) {
    return `${new Intl.NumberFormat('en-US', {
      maximumFractionDigits: 0,
    }).format(amount)} ${symbol}`;
  }
  if (amount >= 100) {
    return `${new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)} ${symbol}`;
  }
  return `${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount)} ${symbol}`;
}

export function formatPercent(value: number): string {
  const sign = value >= 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

// Deterministic seeded pseudo-random generator for stable sparklines & charts
function seededNoise(seedStr: string, index: number): number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= index * 374761393;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function buildSparkline(seed: string, currentPrice: number, change24h: number): number[] {
  const points = 24;
  const startPrice = currentPrice / (1 + change24h / 100);
  const result: number[] = [];
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1);
    const wave = Math.sin(t * Math.PI * 3 + seededNoise(seed, 1) * 4) * 0.015;
    const jitter = (seededNoise(seed, i + 10) - 0.5) * 0.022;
    const interpolated = startPrice + (currentPrice - startPrice) * t;
    const val = i === points - 1 ? currentPrice : Math.max(0.000001, interpolated * (1 + wave + jitter));
    result.push(Number(val.toPrecision(6)));
  }
  return result;
}

export function getTokenHistoricalSeries(
  token: CryptoToken,
  timeframe: Timeframe
): PricePoint[] {
  const configs: Record<Timeframe, {count: number; changePct: number; volatility: number; labels: (i: number, n: number) => string}> = {
    '1H': {
      count: 30,
      changePct: token.change1h,
      volatility: 0.004,
      labels: (i, n) => {
        const minsAgo = (n - 1 - i) * 2;
        return minsAgo === 0 ? 'Now' : `-${minsAgo}m`;
      },
    },
    '24H': {
      count: 24,
      changePct: token.change24h,
      volatility: 0.014,
      labels: (i) => `${String(i).padStart(2, '0')}:00`,
    },
    '7D': {
      count: 28,
      changePct: token.change7d,
      volatility: 0.028,
      labels: (i) => {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        return days[Math.floor(i / 4) % 7];
      },
    },
    '1M': {
      count: 30,
      changePct: token.change1m,
      volatility: 0.042,
      labels: (i) => `Day ${i + 1}`,
    },
    '1Y': {
      count: 24,
      changePct: token.change1y,
      volatility: 0.08,
      labels: (i) => {
        const months = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
        return months[Math.floor(i / 2) % 12];
      },
    },
    'ALL': {
      count: 30,
      changePct: token.change1y * 1.85,
      volatility: 0.11,
      labels: (i) => {
        const year = 2022 + Math.floor(i / 6);
        const q = (i % 4) + 1;
        return `${year} Q${q}`;
      },
    },
  };

  const cfg = configs[timeframe];
  const endPrice = token.price;
  const startPrice = Math.max(0.000001, endPrice / (1 + cfg.changePct / 100));
  const points: PricePoint[] = [];

  for (let i = 0; i < cfg.count; i++) {
    const t = i / (cfg.count - 1);
    const curve = startPrice + (endPrice - startPrice) * Math.pow(t, 0.92);
    const wave = Math.sin(t * Math.PI * 3.5 + seededNoise(token.id + timeframe, 2) * 5) * cfg.volatility;
    const noise = (seededNoise(token.id + timeframe, i + 20) - 0.5) * cfg.volatility;
    const price = i === cfg.count - 1 ? endPrice : Math.max(0.000001, curve * (1 + wave + noise));
    points.push({
      time: cfg.labels(i, cfg.count),
      price: Number(price.toPrecision(6)),
    });
  }
  return points;
}

export function getPortfolioHistoricalSeries(
  tokens: CryptoToken[],
  holdings: PortfolioHolding[],
  timeframe: Timeframe
): {time: string; value: number}[] {
  const activeHoldings = holdings.filter((h) => h.quantity > 0);
  if (activeHoldings.length === 0) {
    return Array.from({length: 12}, (_, i) => ({time: `${i + 1}`, value: 0}));
  }

  const seriesList = activeHoldings
    .map((h) => {
      const token = tokens.find((t) => t.id === h.tokenId);
      if (!token) return null;
      return {
        quantity: h.quantity,
        points: getTokenHistoricalSeries(token, timeframe),
      };
    })
    .filter((item): item is {quantity: number; points: PricePoint[]} => item !== null);

  if (seriesList.length === 0) {
    return Array.from({length: 12}, (_, i) => ({time: `${i + 1}`, value: 0}));
  }

  const pointCount = seriesList[0].points.length;
  const aggregated: {time: string; value: number}[] = [];

  for (let i = 0; i < pointCount; i++) {
    let total = 0;
    for (const s of seriesList) {
      total += (s.points[i]?.price ?? 0) * s.quantity;
    }
    aggregated.push({
      time: seriesList[0].points[i].time,
      value: Number(total.toFixed(2)),
    });
  }

  return aggregated;
}

export const INITIAL_CRYPTO_CATALOG: CryptoToken[] = [
  {
    id: 'ethereum',
    name: 'Ethereum',
    symbol: 'ETH',
    price: 3428.5,
    change1h: 0.42,
    change24h: 3.84,
    change7d: 8.15,
    change1m: 14.2,
    change1y: 62.4,
    marketCap: 412800000000,
    volume24h: 19450000000,
    high24h: 3482.1,
    low24h: 3294.0,
    circulatingSupply: '120.4M ETH',
    network: 'Ethereum Mainnet',
    category: 'Layer 1',
    description:
      'Decentralized, open-source blockchain platform featuring smart contract functionality and the foundational settlement layer for DeFi and Web3.',
    color: '#627EEA',
    accentColor: '#8FA4FF',
    glyph: 'Ξ',
    logoUrl: '/assets/tokens/eth.png',
    sparkline: buildSparkline('ethereum', 3428.5, 3.84),
  },
  {
    id: 'tether',
    name: 'Tether',
    symbol: 'USDT',
    price: 1.0,
    change1h: 0.01,
    change24h: 0.02,
    change7d: 0.04,
    change1m: 0.05,
    change1y: 0.08,
    marketCap: 138500000000,
    volume24h: 64200000000,
    high24h: 1.001,
    low24h: 0.999,
    circulatingSupply: '138.5B USDT',
    network: 'Multi-Chain (ERC-20 / TRC-20)',
    category: 'Stablecoin',
    description:
      'Leading USD-pegged fiat-collateralized stablecoin providing instant dollar liquidity across major blockchains and exchanges.',
    color: '#26A17B',
    accentColor: '#34D399',
    glyph: '₮',
    logoUrl: '/assets/tokens/usdt.png',
    sparkline: buildSparkline('tether', 1.0, 0.02),
  },
  {
    id: 'solana',
    name: 'Solana',
    symbol: 'SOL',
    price: 214.8,
    change1h: 1.12,
    change24h: 6.45,
    change7d: 18.7,
    change1m: 31.4,
    change1y: 148.2,
    marketCap: 101200000000,
    volume24h: 7240000000,
    high24h: 219.4,
    low24h: 198.6,
    circulatingSupply: '471.2M SOL',
    network: 'Solana',
    category: 'Layer 1',
    description:
      'High-throughput monolithic blockchain utilizing Proof of History to deliver sub-second finality and ultra-low transaction costs.',
    color: '#14F195',
    accentColor: '#9945FF',
    glyph: 'S',
    logoUrl: '/assets/tokens/sol.png',
    sparkline: buildSparkline('solana', 214.8, 6.45),
  },
  {
    id: 'bnb',
    name: 'BNB',
    symbol: 'BNB',
    price: 642.3,
    change1h: -0.18,
    change24h: 1.92,
    change7d: 4.6,
    change1m: 9.8,
    change1y: 88.5,
    marketCap: 93600000000,
    volume24h: 2180000000,
    high24h: 651.0,
    low24h: 628.4,
    circulatingSupply: '145.8M BNB',
    network: 'BNB Smart Chain',
    category: 'Layer 1',
    description:
      'Native utility token powering the BNB Chain ecosystem, decentralized exchanges, gas fees, and cross-chain governance.',
    color: '#F3BA2F',
    accentColor: '#FDE047',
    glyph: 'B',
    logoUrl: '/assets/tokens/bnb.png',
    sparkline: buildSparkline('bnb', 642.3, 1.92),
  },
  {
    id: 'usdc',
    name: 'USDC',
    symbol: 'USDC',
    price: 1.0,
    change1h: 0.0,
    change24h: 0.01,
    change7d: 0.02,
    change1m: 0.03,
    change1y: 0.05,
    marketCap: 46800000000,
    volume24h: 9850000000,
    high24h: 1.001,
    low24h: 0.999,
    circulatingSupply: '46.8B USDC',
    network: 'Ethereum / Solana / Base',
    category: 'Stablecoin',
    description:
      'Fully reserved digital dollar issued by Circle, backed 1:1 by cash and short-duration U.S. Treasury assets for programmable global settlement.',
    color: '#2775CA',
    accentColor: '#60A5FA',
    glyph: '$',
    logoUrl: '/assets/tokens/usdc.png',
    sparkline: buildSparkline('usdc', 1.0, 0.01),
  },
  {
    id: 'xrp',
    name: 'XRP',
    symbol: 'XRP',
    price: 1.48,
    change1h: 0.65,
    change24h: 4.28,
    change7d: 12.9,
    change1m: 26.1,
    change1y: 112.4,
    marketCap: 84100000000,
    volume24h: 4920000000,
    high24h: 1.53,
    low24h: 1.39,
    circulatingSupply: '56.8B XRP',
    network: 'XRP Ledger',
    category: 'Payments',
    description:
      'Digital asset built on the XRP Ledger for fast, energy-efficient cross-border institutional settlements and liquidity bridging.',
    color: '#00AAE4',
    accentColor: '#38BDF8',
    glyph: '✕',
    logoUrl: '/assets/tokens/xrp.png',
    sparkline: buildSparkline('xrp', 1.48, 4.28),
  },
  {
    id: 'cardano',
    name: 'Cardano',
    symbol: 'ADA',
    price: 0.78,
    change1h: -0.31,
    change24h: -1.45,
    change7d: 5.2,
    change1m: 11.4,
    change1y: 48.9,
    marketCap: 27400000000,
    volume24h: 980000000,
    high24h: 0.81,
    low24h: 0.76,
    circulatingSupply: '35.1B ADA',
    network: 'Cardano',
    category: 'Layer 1',
    description:
      'Peer-reviewed Proof-of-Stake blockchain platform engineered with formal verification for sustainable decentralized governance.',
    color: '#0033AD',
    accentColor: '#3B82F6',
    glyph: '₳',
    sparkline: buildSparkline('cardano', 0.78, -1.45),
  },
  {
    id: 'dogecoin',
    name: 'Dogecoin',
    symbol: 'DOGE',
    price: 0.284,
    change1h: 0.94,
    change24h: 7.12,
    change7d: 15.4,
    change1m: 42.0,
    change1y: 194.6,
    marketCap: 41700000000,
    volume24h: 3640000000,
    high24h: 0.296,
    low24h: 0.261,
    circulatingSupply: '146.8B DOGE',
    network: 'Dogecoin',
    category: 'Currency',
    description:
      'Open-source peer-to-peer digital currency featuring fast block intervals, low fees, and one of the largest grassroots communities in crypto.',
    color: '#C2A633',
    accentColor: '#FACC15',
    glyph: 'Ð',
    logoUrl: '/assets/tokens/doge.png',
    sparkline: buildSparkline('dogecoin', 0.284, 7.12),
  },
  {
    id: 'tron',
    name: 'TRON',
    symbol: 'TRX',
    price: 0.215,
    change1h: 0.14,
    change24h: 1.18,
    change7d: 3.4,
    change1m: 8.7,
    change1y: 74.2,
    marketCap: 18600000000,
    volume24h: 810000000,
    high24h: 0.219,
    low24h: 0.211,
    circulatingSupply: '86.4B TRX',
    network: 'TRON',
    category: 'Layer 1',
    description:
      'Delegated Proof-of-Stake network optimized for high-volume stablecoin settlement and decentralized digital entertainment.',
    color: '#EB0029',
    accentColor: '#F87171',
    glyph: 'T',
    logoUrl: '/assets/tokens/trx.png',
    sparkline: buildSparkline('tron', 0.215, 1.18),
  },
  {
    id: 'hyperliquid',
    name: 'Hyperliquid',
    symbol: 'HYPE',
    price: 24.65,
    change1h: 1.85,
    change24h: 9.42,
    change7d: 26.8,
    change1m: 64.5,
    change1y: 310.0,
    marketCap: 8240000000,
    volume24h: 690000000,
    high24h: 25.4,
    low24h: 22.15,
    circulatingSupply: '333.9M HYPE',
    network: 'Hyperliquid L1',
    category: 'DeFi / L1',
    description:
      'Purpose-built Layer 1 blockchain powering a fully on-chain central limit order book perpetuals and spot exchange with sub-second finality.',
    color: '#50F5D6',
    accentColor: '#99F6E4',
    glyph: 'H',
    logoUrl: '/assets/tokens/hype.png',
    sparkline: buildSparkline('hyperliquid', 24.65, 9.42),
  },
  {
    id: 'zcash',
    name: 'Zcash',
    symbol: 'ZEC',
    price: 48.3,
    change1h: 0.54,
    change24h: 4.16,
    change7d: 11.3,
    change1m: 24.8,
    change1y: 78.5,
    marketCap: 790000000,
    volume24h: 118000000,
    high24h: 49.8,
    low24h: 45.9,
    circulatingSupply: '16.3M ZEC',
    network: 'Zcash',
    category: 'Privacy',
    description:
      'Zero-knowledge proof digital currency enabling shielded, cryptographically private transactions alongside optional transparent auditability.',
    color: '#F4B728',
    accentColor: '#FDE047',
    glyph: 'ⓩ',
    logoUrl: '/assets/tokens/zec.png',
    sparkline: buildSparkline('zcash', 48.3, 4.16),
  },
  {
    id: 'avalanche',
    name: 'Avalanche',
    symbol: 'AVAX',
    price: 41.6,
    change1h: -0.25,
    change24h: -2.14,
    change7d: 6.8,
    change1m: 19.3,
    change1y: 72.1,
    marketCap: 17050000000,
    volume24h: 745000000,
    high24h: 43.1,
    low24h: 40.9,
    circulatingSupply: '409.8M AVAX',
    network: 'Avalanche C-Chain',
    category: 'Layer 1',
    description:
      'Smart contracts platform utilizing customizable Subnets and Snowball consensus for near-instant finality and enterprise tokenization.',
    color: '#E84142',
    accentColor: '#FB7185',
    glyph: 'A',
    sparkline: buildSparkline('avalanche', 41.6, -2.14),
  },
  {
    id: 'chainlink',
    name: 'Chainlink',
    symbol: 'LINK',
    price: 22.85,
    change1h: 0.78,
    change24h: 5.14,
    change7d: 14.2,
    change1m: 28.5,
    change1y: 66.8,
    marketCap: 14350000000,
    volume24h: 912000000,
    high24h: 23.4,
    low24h: 21.5,
    circulatingSupply: '626.8M LINK',
    network: 'Ethereum / CCIP',
    category: 'Oracle',
    description:
      'Industry-standard decentralized oracle network providing tamper-proof market data, verifiable randomness, and cross-chain messaging (CCIP).',
    color: '#375BD2',
    accentColor: '#60A5FA',
    glyph: '⬡',
    sparkline: buildSparkline('chainlink', 22.85, 5.14),
  },
  {
    id: 'toncoin',
    name: 'Toncoin',
    symbol: 'TON',
    price: 6.18,
    change1h: 0.33,
    change24h: 2.74,
    change7d: 7.9,
    change1m: 15.1,
    change1y: 138.4,
    marketCap: 15700000000,
    volume24h: 460000000,
    high24h: 6.32,
    low24h: 5.98,
    circulatingSupply: '2.54B TON',
    network: 'TON',
    category: 'Layer 1',
    description:
      'Decentralized layer-1 blockchain integrated natively with Telegram mini-apps, supporting dynamic sharding for massive consumer scale.',
    color: '#0098EA',
    accentColor: '#38BDF8',
    glyph: '◇',
    sparkline: buildSparkline('toncoin', 6.18, 2.74),
  },
  {
    id: 'sui',
    name: 'Sui',
    symbol: 'SUI',
    price: 3.64,
    change1h: 1.48,
    change24h: 8.92,
    change7d: 24.6,
    change1m: 58.2,
    change1y: 285.0,
    marketCap: 10350000000,
    volume24h: 1620000000,
    high24h: 3.74,
    low24h: 3.31,
    circulatingSupply: '2.84B SUI',
    network: 'Sui Mainnet',
    category: 'Layer 1',
    description:
      'Object-centric Move-based smart contract blockchain engineered for parallel execution and consumer-grade Web3 experiences.',
    color: '#4DA2FF',
    accentColor: '#7DD3FC',
    glyph: '💧',
    sparkline: buildSparkline('sui', 3.64, 8.92),
  },
  {
    id: 'shiba-inu',
    name: 'Shiba Inu',
    symbol: 'SHIB',
    price: 0.0000248,
    change1h: -0.42,
    change24h: -3.12,
    change7d: 9.4,
    change1m: 22.7,
    change1y: 142.3,
    marketCap: 14600000000,
    volume24h: 1120000000,
    high24h: 0.0000261,
    low24h: 0.0000241,
    circulatingSupply: '589.2T SHIB',
    network: 'Ethereum / Shibarium',
    category: 'Ecosystem',
    description:
      'Community-governed Ethereum token backed by the Shibarium Layer-2 rollup, decentralized exchange, and metaverse ecosystem.',
    color: '#FFA409',
    accentColor: '#FB923C',
    glyph: 'S',
    sparkline: buildSparkline('shiba-inu', 0.0000248, -3.12),
  },
  {
    id: 'polkadot',
    name: 'Polkadot',
    symbol: 'DOT',
    price: 8.42,
    change1h: 0.19,
    change24h: 1.56,
    change7d: 4.1,
    change1m: 12.8,
    change1y: 38.4,
    marketCap: 12100000000,
    volume24h: 385000000,
    high24h: 8.64,
    low24h: 8.19,
    circulatingSupply: '1.44B DOT',
    network: 'Polkadot Relay',
    category: 'Interoperability',
    description:
      'Multi-chain sharded protocol connecting specialized blockchains (parachains) into a unified, cryptographically secure network.',
    color: '#E6007A',
    accentColor: '#F472B6',
    glyph: '●',
    sparkline: buildSparkline('polkadot', 8.42, 1.56),
  },
  {
    id: 'litecoin',
    name: 'Litecoin',
    symbol: 'LTC',
    price: 96.4,
    change1h: -0.11,
    change24h: 0.85,
    change7d: 3.9,
    change1m: 10.2,
    change1y: 32.1,
    marketCap: 7250000000,
    volume24h: 590000000,
    high24h: 98.2,
    low24h: 94.7,
    circulatingSupply: '75.2M LTC',
    network: 'Litecoin',
    category: 'Payments',
    description:
      'Lightweight peer-to-peer payment cryptocurrency offering faster block generation times and Scrypt proof-of-work security.',
    color: '#345D9D',
    accentColor: '#60A5FA',
    glyph: 'Ł',
    sparkline: buildSparkline('litecoin', 96.4, 0.85),
  },
  {
    id: 'bitcoin-cash',
    name: 'Bitcoin Cash',
    symbol: 'BCH',
    price: 468.2,
    change1h: 0.28,
    change24h: -0.94,
    change7d: 2.7,
    change1m: 7.4,
    change1y: 84.6,
    marketCap: 9260000000,
    volume24h: 412000000,
    high24h: 477.5,
    low24h: 461.0,
    circulatingSupply: '19.8M BCH',
    network: 'Bitcoin Cash',
    category: 'Payments',
    description:
      'Peer-to-peer electronic cash system designed with larger block sizes for high-throughput, low-fee everyday transactions.',
    color: '#0AC18E',
    accentColor: '#34D399',
    glyph: '₿',
    sparkline: buildSparkline('bitcoin-cash', 468.2, -0.94),
  },
];

export const DEFAULT_HOLDINGS: PortfolioHolding[] = [
  {tokenId: 'ethereum', quantity: 4.25},
  {tokenId: 'solana', quantity: 38.5},
  {tokenId: 'usdc', quantity: 2450},
  {tokenId: 'hyperliquid', quantity: 140},
  {tokenId: 'chainlink', quantity: 240},
  {tokenId: 'avalanche', quantity: 85},
  {tokenId: 'sui', quantity: 920},
];

export const DEFAULT_FAVORITES: string[] = [
  'ethereum',
  'solana',
  'hyperliquid',
  'zcash',
  'usdc',
  'chainlink',
];

export const DEFAULT_TRANSACTIONS: TransactionRecord[] = [
  {
    id: 'tx-01',
    type: 'receive',
    tokenId: 'ethereum',
    tokenSymbol: 'ETH',
    amount: 1.25,
    usdValueAtTime: 4285.62,
    counterparty: '0x71C...89A2',
    txHash: '0x9a4f8b21c6e703f4d8e2910b72c18a3f92d4e18b',
    networkFeeUsd: 1.84,
    timestamp: '2026-11-12T18:40:00Z',
    status: 'Confirmed',
  },
  {
    id: 'tx-02',
    type: 'swap',
    tokenId: 'ethereum',
    tokenSymbol: 'ETH',
    amount: 0.45,
    usdValueAtTime: 1542.82,
    toTokenId: 'sui',
    toTokenSymbol: 'SUI',
    toAmount: 423.85,
    counterparty: 'Nexus Aggregator',
    txHash: '0x3b71c09d4a22e18b9c5f7d3a0124e87b65a9c01d',
    networkFeeUsd: 0.62,
    timestamp: '2026-11-11T14:15:00Z',
    status: 'Confirmed',
  },
  {
    id: 'tx-03',
    type: 'buy',
    tokenId: 'solana',
    tokenSymbol: 'SOL',
    amount: 12.5,
    usdValueAtTime: 2685.0,
    counterparty: 'Apple Pay · Card •••• 4829',
    txHash: '5xK9mR3qP2wL8vN7jH4bC1zY6dF9tG2nM8kP4qW1s',
    networkFeeUsd: 0.01,
    timestamp: '2026-11-10T09:32:00Z',
    status: 'Confirmed',
  },
  {
    id: 'tx-04',
    type: 'send',
    tokenId: 'chainlink',
    tokenSymbol: 'LINK',
    amount: 45,
    usdValueAtTime: 1028.25,
    counterparty: '0x49E...31D4',
    txHash: '0x6c2e91f8a3b45d01e7f2a89c3b1d4e7f8a9c0b2e',
    networkFeeUsd: 1.45,
    timestamp: '2026-11-08T21:05:00Z',
    status: 'Confirmed',
  },
  {
    id: 'tx-05',
    type: 'receive',
    tokenId: 'avalanche',
    tokenSymbol: 'AVAX',
    amount: 35,
    usdValueAtTime: 1456.0,
    counterparty: '0x2B8...94F1',
    txHash: '0x8d4a72c5e91f3b6a08d2e4c7f19a3b5d8e0c2a4f',
    networkFeeUsd: 0.14,
    timestamp: '2026-11-05T11:50:00Z',
    status: 'Confirmed',
  },
];

export const DEFAULT_PREFERENCES: WalletPreferences = {
  walletName: 'Nexus Vault',
  currency: 'USD',
  theme: 'dark',
  layout: 'comfortable',
  hideAllBalances: false,
  sections: {
    showPortfolioChart: true,
    showQuickActions: true,
    showAllocation: true,
    showAssetsPreview: true,
    showRecentActivity: true,
  },
};

export function getDemoWalletAddress(tokenId: string): string {
  const solLike = ['solana', 'sui', 'toncoin'];
  if (tokenId === 'solana') return '7xKpR9mQvN4wL8jH2bC5zY1dF6tG3nM8kP4qW9sV2aB';
  if (tokenId === 'sui') return '0x92f4a8c1e3b7d5029a4f6c8e1d3b5a7c9e0f2d4a8c1e3b7d5029a4f6c8e1d3b5';
  if (tokenId === 'toncoin') return 'UQBx7K9pLmQvN4wR8jH2bC5zY1dF6tG3nM8kP4qW9sV2aB3E';
  if (tokenId === 'xrp') return 'rNexusDemo7xKpR9mQvN4wL8jH2bC5zY';
  if (solLike.includes(tokenId)) return '0x71C8A4B9F2E1D3C5A6B7E8F9D0C1A2B3C4D589A2';
  return '0x71C8A4B9F2E1D3C5A6B7E8F9D0C1A2B3C4D589A2';
}
