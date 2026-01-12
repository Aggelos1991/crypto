import type { PreBreakoutSignal, BreakoutSignal, BacktestResult } from '../types'

const API_BASE = '/api'

// Helper to calculate peak probability (matches peak_probability.py)
function calcPeakProbability(days: number, p60: number, p75: number): 'LOW' | 'MEDIUM' | 'HIGH' {
  if (days < p60) return 'LOW'
  if (days < p75) return 'MEDIUM'
  return 'HIGH'
}

// Mock BREAKOUT CONFIRMED signals (matches breakout_trigger.py)
const now = new Date()
const day1 = new Date(now); day1.setDate(now.getDate() - 5)
const day2 = new Date(now); day2.setDate(now.getDate() - 18)
const day3 = new Date(now); day3.setDate(now.getDate() - 26)

export const mockBreakoutSignals: BreakoutSignal[] = [
  {
    symbol: 'RENDER',
    name: 'Render Token',
    signal_type: 'breakout',
    trigger: 'range_high + volume',
    entry_zone: '$7.85 – $8.05',
    price: 8.12,
    market_cap: 3100000000,
    confidence: 'high',
    confirmed_at: day1.toISOString(),
    days_since_breakout: 5,
    time_to_peak: {
      median_days: 16,
      p60_days: 20,
      p75_days: 26,
      p85_days: 32,
    },
    peak_probability: calcPeakProbability(5, 20, 26), // LOW - HOLD
  },
  {
    symbol: 'FET',
    name: 'Fetch.ai',
    signal_type: 'breakout',
    trigger: 'range_high + volume',
    entry_zone: '$2.15 – $2.22',
    price: 2.28,
    market_cap: 1900000000,
    confidence: 'high',
    confirmed_at: day2.toISOString(),
    days_since_breakout: 18,
    time_to_peak: {
      median_days: 14,
      p60_days: 18,
      p75_days: 24,
      p85_days: 30,
    },
    peak_probability: calcPeakProbability(18, 18, 24), // MEDIUM - SCALE OUT
  },
  {
    symbol: 'RON',
    name: 'Ronin',
    signal_type: 'breakout',
    trigger: 'range_high + volume',
    entry_zone: '$1.82 – $1.88',
    price: 1.92,
    market_cap: 850000000,
    confidence: 'medium',
    confirmed_at: day3.toISOString(),
    days_since_breakout: 26,
    time_to_peak: {
      median_days: 15,
      p60_days: 19,
      p75_days: 25,
      p85_days: 31,
    },
    peak_probability: calcPeakProbability(26, 19, 25), // HIGH - EXIT
  },
]

// Decision logic from decision_engine.py
function decideAction(score: number, peakProb: string, days: number, median: number, p75: number) {
  if (score >= 75 && peakProb === 'LOW' && days <= median) {
    return { action: 'BUY' as const, confidence: 'HIGH' as const, reason: 'early_pre_breakout_low_peak_risk' }
  } else if (days <= p75 && (peakProb === 'LOW' || peakProb === 'MEDIUM')) {
    return { action: 'HOLD' as const, confidence: 'MEDIUM' as const, reason: 'mid_cycle_trend_intact' }
  }
  return { action: 'SCALE_OUT' as const, confidence: 'HIGH' as const, reason: 'late_cycle_peak_risk' }
}

// Mock PRE-BREAKOUT signals (matches scoring_engine.py)
export const mockSignals: PreBreakoutSignal[] = [
  {
    symbol: 'PEPE',
    name: 'Pepe',
    signal_type: 'pre_breakout',
    pre_breakout_score: 80,
    price: 0.00001234,
    market_cap: 4200000000,
    range_24h_pct: 4.2,
    change_7d: -8.5,
    change_30d: -32.4,
    expected_window_days: 30,
    expected_move_pct: '25-160%',
    days_since_breakout: 0,
    peak_probability: 'LOW',
    action: 'BUY',
    human_summary: 'Early-stage setup with strong recent correction, peak risk low. Statistical models suggest a potential 25-160% move, current bias: BUY.',
    decision: decideAction(80, 'LOW', 0, 16, 26),
    rapid_score: {
      total: 65,
      volatility_compression: true,
      volatility_expansion: false,
      relative_volume: 2.8,
      break_30d_high: false,
      break_90d_high: false,
      trend_strength: 0.45,
    },
    metrics: {
      volume_momentum: 1.45,
      volatility_compression: 0.72,
      range_break: false,
    },
  },
  {
    symbol: 'WIF',
    name: 'dogwifhat',
    signal_type: 'pre_breakout',
    pre_breakout_score: 75,
    price: 2.45,
    market_cap: 2400000000,
    range_24h_pct: 5.1,
    change_7d: -5.2,
    change_30d: -28.7,
    expected_window_days: 30,
    expected_move_pct: '25-100%',
    days_since_breakout: 0,
    peak_probability: 'LOW',
    action: 'BUY',
    human_summary: 'Early-stage setup with strong recent correction, peak risk low. Statistical models suggest a potential 25-100% move, current bias: BUY.',
    decision: decideAction(75, 'LOW', 0, 14, 24),
    rapid_score: {
      total: 55,
      volatility_compression: true,
      volatility_expansion: false,
      relative_volume: 2.1,
      break_30d_high: false,
      break_90d_high: false,
      trend_strength: 0.38,
    },
    metrics: {
      volume_momentum: 1.32,
      volatility_compression: 0.68,
      range_break: false,
    },
  },
  {
    symbol: 'BONK',
    name: 'Bonk',
    signal_type: 'pre_breakout',
    pre_breakout_score: 70,
    price: 0.00002156,
    market_cap: 1500000000,
    range_24h_pct: 5.8,
    change_7d: -12.3,
    change_30d: -26.1,
    expected_window_days: 30,
    expected_move_pct: '25-100%',
    days_since_breakout: 0,
    peak_probability: 'LOW',
    action: 'BUY',
    human_summary: 'Early-stage setup with strong recent correction, peak risk low. Statistical models suggest a potential 25-100% move, current bias: BUY.',
    decision: decideAction(70, 'LOW', 0, 15, 25),
    rapid_score: {
      total: 45,
      volatility_compression: true,
      volatility_expansion: false,
      relative_volume: 1.8,
      break_30d_high: false,
      break_90d_high: false,
      trend_strength: 0.32,
    },
    metrics: {
      volume_momentum: 1.28,
      volatility_compression: 0.75,
      range_break: false,
    },
  },
  {
    symbol: 'ARB',
    name: 'Arbitrum',
    signal_type: 'pre_breakout',
    pre_breakout_score: 65,
    price: 1.12,
    market_cap: 3800000000,
    range_24h_pct: 3.9,
    change_7d: -6.8,
    change_30d: -18.4,
    expected_window_days: 30,
    expected_move_pct: '25-100%',
    days_since_breakout: 0,
    peak_probability: 'LOW',
    action: 'BUY',
    human_summary: 'Early-stage setup with moderate pullback, peak risk low. Statistical models suggest a potential 25-100% move, current bias: BUY.',
    decision: decideAction(65, 'LOW', 0, 16, 26),
    rapid_score: {
      total: 50,
      volatility_compression: true,
      volatility_expansion: false,
      relative_volume: 1.5,
      break_30d_high: false,
      break_90d_high: false,
      trend_strength: 0.55,
    },
    metrics: {
      volume_momentum: 1.15,
      volatility_compression: 0.65,
      range_break: false,
    },
  },
  {
    symbol: 'INJ',
    name: 'Injective',
    signal_type: 'pre_breakout',
    pre_breakout_score: 65,
    price: 28.50,
    market_cap: 2700000000,
    range_24h_pct: 4.5,
    change_7d: -9.2,
    change_30d: -22.1,
    expected_window_days: 30,
    expected_move_pct: '25-100%',
    days_since_breakout: 0,
    peak_probability: 'LOW',
    action: 'BUY',
    human_summary: 'Early-stage setup with moderate pullback, peak risk low. Statistical models suggest a potential 25-100% move, current bias: BUY.',
    decision: decideAction(65, 'LOW', 0, 15, 24),
    rapid_score: {
      total: 40,
      volatility_compression: false,
      volatility_expansion: false,
      relative_volume: 1.2,
      break_30d_high: false,
      break_90d_high: false,
      trend_strength: 0.48,
    },
    metrics: {
      volume_momentum: 1.08,
      volatility_compression: 0.82,
      range_break: false,
    },
  },
  {
    symbol: 'TIA',
    name: 'Celestia',
    signal_type: 'pre_breakout',
    pre_breakout_score: 60,
    price: 8.75,
    market_cap: 1800000000,
    range_24h_pct: 5.5,
    change_7d: -4.1,
    change_30d: -15.8,
    expected_window_days: 30,
    expected_move_pct: '25-50%',
    days_since_breakout: 0,
    peak_probability: 'LOW',
    action: 'BUY',
    human_summary: 'Early-stage setup with moderate pullback, peak risk low. Statistical models suggest a potential 25-50% move, current bias: BUY.',
    decision: decideAction(60, 'LOW', 0, 14, 22),
    rapid_score: {
      total: 35,
      volatility_compression: false,
      volatility_expansion: false,
      relative_volume: 1.1,
      break_30d_high: false,
      break_90d_high: false,
      trend_strength: 0.42,
    },
    metrics: {
      volume_momentum: 0.98,
      volatility_compression: 0.88,
      range_break: false,
    },
  },
  {
    symbol: 'SEI',
    name: 'Sei',
    signal_type: 'pre_breakout',
    pre_breakout_score: 55,
    price: 0.52,
    market_cap: 1500000000,
    range_24h_pct: 5.2,
    change_7d: -7.5,
    change_30d: -14.2,
    expected_window_days: 30,
    expected_move_pct: '25-50%',
    days_since_breakout: 0,
    peak_probability: 'LOW',
    action: 'BUY',
    human_summary: 'Early-stage setup with moderate pullback, peak risk low. Statistical models suggest a potential 25-50% move, current bias: BUY.',
    decision: decideAction(55, 'LOW', 0, 15, 24),
    rapid_score: {
      total: 30,
      volatility_compression: false,
      volatility_expansion: false,
      relative_volume: 0.9,
      break_30d_high: false,
      break_90d_high: false,
      trend_strength: 0.35,
    },
    metrics: {
      volume_momentum: 0.92,
      volatility_compression: 0.91,
      range_break: false,
    },
  },
  {
    symbol: 'JUP',
    name: 'Jupiter',
    signal_type: 'pre_breakout',
    pre_breakout_score: 55,
    price: 0.92,
    market_cap: 1250000000,
    range_24h_pct: 4.8,
    change_7d: -3.2,
    change_30d: -11.5,
    expected_window_days: 30,
    expected_move_pct: '25-50%',
    days_since_breakout: 0,
    peak_probability: 'LOW',
    action: 'BUY',
    human_summary: 'Early-stage setup with moderate pullback, peak risk low. Statistical models suggest a potential 25-50% move, current bias: BUY.',
    decision: decideAction(55, 'LOW', 0, 16, 25),
    rapid_score: {
      total: 25,
      volatility_compression: false,
      volatility_expansion: false,
      relative_volume: 0.85,
      break_30d_high: false,
      break_90d_high: false,
      trend_strength: 0.28,
    },
    metrics: {
      volume_momentum: 0.88,
      volatility_compression: 0.94,
      range_break: false,
    },
  },
]

export function generateBacktest(symbol: string): BacktestResult {
  return {
    symbol,
    period_days: 30,
    win_rate: Math.round((0.55 + Math.random() * 0.17) * 100) / 100,
    avg_gain_pct: Math.round((30 + Math.random() * 50) * 10) / 10,
    max_gain_pct: Math.round((80 + Math.random() * 80) * 10) / 10,
    max_drawdown_pct: Math.round((-35 + Math.random() * 25) * 10) / 10,
    time_to_peak: {
      median_days: 12 + Math.floor(Math.random() * 8),
      p60_days: 20 + Math.floor(Math.random() * 6),
      p75_days: 26 + Math.floor(Math.random() * 6),
      p85_days: 32 + Math.floor(Math.random() * 8),
    },
    sell_window: 'Day 24-31',
    exit_logic: 'probability_based_scale_out',
  }
}

// Simulated scan function (in real app this calls your Python backend)
export async function runScan(topN: number = 20): Promise<PreBreakoutSignal[]> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1500))
  return mockSignals.slice(0, topN)
}

// Simulated breakout scan (checks for confirmed breakouts)
export async function runBreakoutScan(topN: number = 20): Promise<BreakoutSignal[]> {
  await new Promise(resolve => setTimeout(resolve, 1200))
  return mockBreakoutSignals.slice(0, topN)
}

export async function runBacktest(symbol: string): Promise<BacktestResult> {
  await new Promise(resolve => setTimeout(resolve, 800))
  return generateBacktest(symbol)
}
