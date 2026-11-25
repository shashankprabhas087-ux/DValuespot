export type Exchange = "NSE" | "BSE";

export type Sector =
  | "Banking & Finance"
  | "IT & Software"
  | "Oil, Gas & Energy"
  | "Healthcare & Pharma"
  | "Automobile"
  | "FMCG & Consumer"
  | "Metals & Mining"
  | "Infrastructure & Capital Goods"
  | "Telecom & Media"
  | "Power & Utilities";

export type Timeframe = "1D" | "1W" | "1M" | "1Y" | "5Y";

export interface User {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface DemoAccount {
  id: string;
  userId: string;
  status: "DEMO_ACTIVE";
  virtualCashPaise: number;
  createdAt: string;
}

export interface Stock {
  id: string;
  symbol: string;
  companyName: string;
  exchange: Exchange;
  sector: Sector;
  overview: string;
  simulatedPricePaise: number;
  previousClosePaise: number;
  volume: number;
  averageVolume30d: number | null;
  marketCapPaise: number | null;
  week52HighPaise: number;
  week52LowPaise: number;
  dataLabel: "MOCK";
  updatedAt: string;
}

export interface PricePoint {
  stockId: string;
  timeframe: Timeframe;
  timestamp: string;
  label: string;
  closePaise: number;
  volume: number | null;
}

export interface Holding {
  stockId: string;
  quantity: number;
  averageCostPaise: number;
  totalCostPaise: number;
}

export type OrderSide = "BUY" | "SELL";
export type OrderType = "MARKET" | "LIMIT";
export type OrderStatus = "PENDING" | "EXECUTED" | "CANCELLED" | "REJECTED";

export interface Order {
  id: string;
  stockId: string;
  side: OrderSide;
  orderType: OrderType;
  quantity: number;
  limitPricePaise: number | null;
  executedPricePaise: number | null;
  status: OrderStatus;
  rejectionReason: string | null;
  clientRequestId: string;
  createdAt: string;
  executedAt: string | null;
}

export interface Transaction {
  id: string;
  orderId: string;
  stockId: string;
  side: OrderSide;
  quantity: number;
  pricePaise: number;
  grossAmountPaise: number;
  feesPaise: number;
  realizedPnlPaise: number | null;
  createdAt: string;
}

export interface Watchlist {
  id: string;
  name: string;
  stockIds: string[];
  createdAt: string;
}

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";
export type RecommendationCategory =
  | "Positive outlook"
  | "Neutral outlook"
  | "Watchlist candidate";

export interface RecommendationFactor {
  name: string;
  weight: number;
  normalizedScore: number | null;
  contribution: number;
  available: boolean;
  explanation: string;
}

export interface Recommendation {
  stockId: string;
  score: number;
  category: RecommendationCategory;
  riskLevel: RiskLevel;
  dataCoveragePct: number;
  factors: RecommendationFactor[];
  caveats: string[];
  generatedAt: string;
}

export interface QuoteOverride {
  simulatedPricePaise: number;
  previousClosePaise: number;
  volume: number;
  updatedAt: string;
}

export interface MarketTickState {
  tickCount: number;
  lastTickAt: string;
  quoteOverrides: Record<string, QuoteOverride>;
}

export interface AdvisorChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  referencedStockIds: string[];
  createdAt: string;
}

export interface PersistedAppState {
  schemaVersion: 1;
  users: User[];
  sessionUserId: string | null;
  accounts: DemoAccount[];
  holdings: Record<string, Holding[]>;
  orders: Record<string, Order[]>;
  transactions: Record<string, Transaction[]>;
  watchlists: Record<string, Watchlist[]>;
  marketTick: MarketTickState;
}
