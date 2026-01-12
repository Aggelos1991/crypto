import { useState, useCallback } from 'react'
import { runScan, runBreakoutScan, runBacktest, mockSignals, mockBreakoutSignals } from '../services/api'
import type { PreBreakoutSignal, BreakoutSignal, BacktestResult, ScannerStatus } from '../types'

export function useScanner() {
  const [signals, setSignals] = useState<PreBreakoutSignal[]>(mockSignals)
  const [status, setStatus] = useState<ScannerStatus>({
    isScanning: false,
    lastScan: new Date().toISOString(),
    totalScanned: 250,
    signalsFound: mockSignals.length,
  })

  const scan = useCallback(async (topN: number = 20) => {
    setStatus(prev => ({ ...prev, isScanning: true }))
    try {
      const results = await runScan(topN)
      setSignals(results)
      setStatus({
        isScanning: false,
        lastScan: new Date().toISOString(),
        totalScanned: 250,
        signalsFound: results.length,
      })
      return results
    } catch (error) {
      setStatus(prev => ({ ...prev, isScanning: false }))
      throw error
    }
  }, [])

  return { signals, status, scan }
}

export function useBreakoutScanner() {
  const [signals, setSignals] = useState<BreakoutSignal[]>(mockBreakoutSignals)
  const [status, setStatus] = useState<ScannerStatus>({
    isScanning: false,
    lastScan: new Date().toISOString(),
    totalScanned: 250,
    signalsFound: mockBreakoutSignals.length,
  })

  const scan = useCallback(async (topN: number = 20) => {
    setStatus(prev => ({ ...prev, isScanning: true }))
    try {
      const results = await runBreakoutScan(topN)
      setSignals(results)
      setStatus({
        isScanning: false,
        lastScan: new Date().toISOString(),
        totalScanned: 250,
        signalsFound: results.length,
      })
      return results
    } catch (error) {
      setStatus(prev => ({ ...prev, isScanning: false }))
      throw error
    }
  }, [])

  return { signals, status, scan }
}

export function useBacktest() {
  const [result, setResult] = useState<BacktestResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const backtest = useCallback(async (symbol: string) => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await runBacktest(symbol)
      setResult(data)
      return data
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backtest failed')
      throw err
    } finally {
      setIsLoading(false)
    }
  }, [])

  const clear = useCallback(() => {
    setResult(null)
    setError(null)
  }, [])

  return { result, isLoading, error, backtest, clear }
}
