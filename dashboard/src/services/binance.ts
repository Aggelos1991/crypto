import type { BinancePosition } from '../types'

// Status response from backend
interface BackendStatus {
  configured: boolean
  testnet: boolean
  message: string
}

// Check if backend has API keys configured
export async function checkBackendStatus(): Promise<BackendStatus> {
  const response = await fetch('/api/status')
  if (!response.ok) {
    throw new Error('Backend not reachable')
  }
  return response.json()
}

// Fetch positions from backend (API keys are stored server-side)
export async function fetchBinancePositions(): Promise<BinancePosition[]> {
  const response = await fetch('/api/portfolio')
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Connection failed' }))
    throw new Error(error.detail || `HTTP ${response.status}`)
  }
  
  const data = await response.json()
  
  // Map backend response to frontend format
  return data.positions.map((p: any) => ({
    symbol: p.symbol,
    asset: p.asset,
    quantity: p.quantity,
    avgPrice: p.avgPrice,
    currentPrice: p.currentPrice,
    value: p.value,
    pnl: p.pnl,
    pnlPercent: p.pnlPercent,
    change24h: p.change24h || 0,  // 24H price change
    scannerMatch: undefined, // Will be populated by matching with scanner results
  }))
}

// Mock positions for demo mode
export const mockPositions: BinancePosition[] = [
  {
    symbol: 'PEPEUSDT',
    asset: 'PEPE',
    quantity: 50000000,
    avgPrice: 0.00001050,
    currentPrice: 0.00001234,
    value: 617,
    pnl: 92,
    pnlPercent: 17.5,
    change24h: 5.2,
    scannerMatch: {
      confirmed_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      days_since_breakout: 5,
      phase: 'HOLD',
      peak_probability: 'LOW',
      time_to_peak: { median_days: 16, p60_days: 20, p75_days: 26, p85_days: 32 },
      sell_window_start: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
      sell_window_end: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
    },
  },
  {
    symbol: 'WIFUSDT',
    asset: 'WIF',
    quantity: 150,
    avgPrice: 2.10,
    currentPrice: 2.85,
    value: 427.5,
    pnl: 112.5,
    pnlPercent: 35.7,
    change24h: -2.3,
    scannerMatch: {
      confirmed_at: new Date(Date.now() - 22 * 24 * 60 * 60 * 1000).toISOString(),
      days_since_breakout: 22,
      phase: 'SCALE_OUT',
      peak_probability: 'MEDIUM',
      time_to_peak: { median_days: 18, p60_days: 20, p75_days: 25, p85_days: 30 },
      sell_window_start: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      sell_window_end: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
    },
  },
  {
    symbol: 'BONKUSDT',
    asset: 'BONK',
    quantity: 10000000,
    avgPrice: 0.000025,
    currentPrice: 0.000022,
    value: 220,
    pnl: -30,
    pnlPercent: -12.0,
    change24h: -8.5,
    scannerMatch: {
      confirmed_at: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000).toISOString(),
      days_since_breakout: 35,
      phase: 'EXIT',
      peak_probability: 'HIGH',
      time_to_peak: { median_days: 15, p60_days: 18, p75_days: 24, p85_days: 28 },
      sell_window_start: new Date(Date.now() - 17 * 24 * 60 * 60 * 1000),
      sell_window_end: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000),
    },
  },
]
