// Pre-Breakout Scanner Types (matches scoring_engine.py output)
export interface PreBreakoutSignal {
  symbol: string
  name: string
  signal_type: 'pre_breakout'
  pre_breakout_score: number
  price: number
  market_cap: number
  range_24h_pct: number
  change_7d: number
  change_30d: number
  expected_window_days: number
  expected_move_pct: string // "25-50%", "25-100%", "25-160%"
  days_since_breakout: number
  peak_probability: 'LOW' | 'MEDIUM' | 'HIGH'
  action: 'BUY' | 'HOLD' | 'SELL'
  human_summary?: string
  // From decision_engine.py
  decision: {
    action: 'BUY' | 'HOLD' | 'SCALE_OUT'
    confidence: 'LOW' | 'MEDIUM' | 'HIGH'
    reason: string
  }
  // From rapid_score.py
  rapid_score?: {
    total: number
    volatility_compression: boolean
    volatility_expansion: boolean
    relative_volume: number | null
    break_30d_high: boolean
    break_90d_high: boolean
    trend_strength: number | null
  }
  // From metrics_calculator.py
  metrics?: {
    volume_momentum: number
    volatility_compression: number
    range_break: boolean
  }
}

// Breakout Confirmed Types (matches breakout_trigger.py output)
export interface BreakoutSignal {
  symbol: string
  name: string
  signal_type: 'breakout'
  trigger: string // "range_high + volume"
  entry_zone: string // "0.0123 – 0.0125"
  price: number
  market_cap: number
  confidence: 'low' | 'medium' | 'high'
  // Tracking dates
  confirmed_at: string // ISO date when breakout confirmed
  days_since_breakout: number
  // Time to peak data (from time_to_peak.py)
  time_to_peak: {
    median_days: number
    p60_days: number  // HOLD until here
    p75_days: number  // SCALE OUT until here
    p85_days: number  // EXIT after p75
  }
  // Peak probability: LOW (hold), MEDIUM (scale out), HIGH (exit)
  peak_probability: 'LOW' | 'MEDIUM' | 'HIGH'
}

// Trading phases based on peak_probability.py logic
export type TradingPhase = 'HOLD' | 'SCALE_OUT' | 'EXIT'

// Binance Position (from API)
export interface BinancePosition {
  symbol: string
  asset: string
  quantity: number
  avgPrice: number
  currentPrice: number
  value: number
  pnl: number
  pnlPercent: number
  change24h?: number  // 24-hour price change percentage
  // Tracking data (if matched with scanner)
  scannerMatch?: {
    confirmed_at: string
    days_since_breakout: number
    phase: TradingPhase
    peak_probability: 'LOW' | 'MEDIUM' | 'HIGH'
    time_to_peak: {
      median_days: number
      p60_days: number
      p75_days: number
      p85_days: number
    }
    sell_window_start: Date
    sell_window_end: Date
  }
}

// Binance API Config
export interface BinanceConfig {
  apiKey: string
  secretKey: string
  testnet: boolean
}

// Combined signal type
export type Signal = PreBreakoutSignal | BreakoutSignal

// Backtest Results (matches backtest_engine.py output)
export interface BacktestResult {
  symbol: string
  period_days: number
  win_rate: number
  avg_gain_pct: number
  max_gain_pct: number
  max_drawdown_pct: number
  time_to_peak: {
    median_days: number
    p60_days: number
    p75_days: number
    p85_days: number
  }
  sell_window: string
  exit_logic: string
}

// UI State Types
export type ViewMode = 'grid' | 'table'
export type SortField = 'pre_breakout_score' | 'market_cap' | 'price' | 'change_30d' | 'expected_move_pct'
export type SortOrder = 'asc' | 'desc'

export interface ScanFilters {
  minScore: number
  minMarketCap: number
  searchQuery: string
}

// Scanner Status
export interface ScannerStatus {
  isScanning: boolean
  lastScan: string | null
  totalScanned: number
  signalsFound: number
}
