import { useState, useEffect, useMemo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Wallet, 
  RefreshCw, 
  Settings,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Hand,
  ScaleIcon,
  LogOut,
  BarChart3,
  DollarSign,
  Percent,
  Calendar,
  CheckCircle,
  XCircle,
  Loader2,
  Clock,
  Pause,
  Play,
  Server,
  Zap
} from 'lucide-react'
import type { BinancePosition, TradingPhase } from '../types'
import { 
  checkBackendStatus,
  fetchBinancePositions,
  mockPositions 
} from '../services/binance'

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value)
}

function formatNumber(value: number, decimals = 2): string {
  if (value < 0.0001) return value.toExponential(4)
  return value.toLocaleString(undefined, { maximumFractionDigits: decimals })
}

// Phase config
const phaseConfig = {
  HOLD: {
    bgColor: 'bg-neon-green/10',
    borderColor: 'border-neon-green/30',
    textColor: 'text-neon-green',
    icon: Hand,
    label: 'HOLD',
  },
  SCALE_OUT: {
    bgColor: 'bg-neon-orange/10',
    borderColor: 'border-neon-orange/30',
    textColor: 'text-neon-orange',
    icon: ScaleIcon,
    label: 'SCALE OUT',
  },
  EXIT: {
    bgColor: 'bg-neon-red/10',
    borderColor: 'border-neon-red/30',
    textColor: 'text-neon-red',
    icon: LogOut,
    label: 'EXIT',
  },
}

export default function Portfolio() {
  const [positions, setPositions] = useState<BinancePosition[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [useMockData, setUseMockData] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'error' | 'not_configured'>('disconnected')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [refreshInterval, setRefreshInterval] = useState(30) // seconds
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)
  const [nextRefreshIn, setNextRefreshIn] = useState(30)
  const [backendConfigured, setBackendConfigured] = useState<boolean | null>(null)
  const [isTestnet, setIsTestnet] = useState(false)

  // Check backend status on mount
  useEffect(() => {
    checkBackend()
  }, [])

  const checkBackend = async () => {
    try {
      const status = await checkBackendStatus()
      setBackendConfigured(status.configured)
      setIsTestnet(status.testnet)
      if (status.configured) {
        setUseMockData(false)
      }
    } catch {
      setBackendConfigured(false)
    }
  }

  // Load mock data on mount
  useEffect(() => {
    if (useMockData) {
      setPositions(mockPositions)
      setConnectionStatus('disconnected')
    }
  }, [useMockData])

  // Auto-load positions when not using mock data
  useEffect(() => {
    if (!useMockData && backendConfigured) {
      loadPositions()
    }
  }, [useMockData, backendConfigured])

  // Auto-refresh timer
  useEffect(() => {
    if (!autoRefresh || useMockData || connectionStatus !== 'connected') {
      return
    }

    // Countdown timer
    const countdownInterval = setInterval(() => {
      setNextRefreshIn(prev => {
        if (prev <= 1) {
          return refreshInterval
        }
        return prev - 1
      })
    }, 1000)

    // Refresh timer
    const refreshTimer = setInterval(() => {
      loadPositions()
    }, refreshInterval * 1000)

    return () => {
      clearInterval(countdownInterval)
      clearInterval(refreshTimer)
    }
  }, [autoRefresh, useMockData, connectionStatus, refreshInterval])

  const loadPositions = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setConnectionStatus('connecting')
    
    try {
      const data = await fetchBinancePositions()
      setPositions(data)
      setConnectionStatus('connected')
      setLastUpdated(new Date())
      setNextRefreshIn(refreshInterval)
    } catch (err) {
      console.error('Failed to load positions:', err)
      const message = err instanceof Error ? err.message : 'Failed to connect to Binance'
      setError(message)
      setConnectionStatus('error')
      setPositions([])
    } finally {
      setIsLoading(false)
    }
  }, [refreshInterval])

  const handleConnectLive = async () => {
    setUseMockData(false)
    setShowSettings(false)
  }

  const handleSwitchToDemo = () => {
    setUseMockData(true)
    setPositions(mockPositions)
    setConnectionStatus('disconnected')
    setError(null)
  }

  // Portfolio stats - using 24H change
  const stats = useMemo(() => {
    const totalValue = positions.reduce((sum, p) => sum + p.value, 0)
    
    // Calculate weighted average 24H change based on position value
    const weighted24hChange = totalValue > 0 
      ? positions.reduce((sum, p) => sum + (p.change24h || 0) * (p.value / totalValue), 0)
      : 0
    
    // Calculate 24H P&L in dollars
    const total24hPnl = positions.reduce((sum, p) => {
      const change = p.change24h || 0
      const pnl24h = p.value * (change / 100) / (1 + change / 100)
      return sum + pnl24h
    }, 0)
    
    const holdCount = positions.filter(p => p.scannerMatch?.phase === 'HOLD').length
    const scaleOutCount = positions.filter(p => p.scannerMatch?.phase === 'SCALE_OUT').length
    const exitCount = positions.filter(p => p.scannerMatch?.phase === 'EXIT').length
    
    return { 
      totalValue, 
      total24hPnl, 
      weighted24hChange, 
      holdCount, 
      scaleOutCount, 
      exitCount
    }
  }, [positions])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <motion.h1
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-display font-bold tracking-wider text-white flex items-center gap-3"
          >
            <Wallet className="w-8 h-8 text-cyber-400" />
            Portfolio Tracker
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="text-gray-400 mt-1"
          >
            {connectionStatus === 'connected' ? (
              <span className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-neon-green" />
                Connected to Binance {isTestnet && '(Testnet)'} • {positions.length} positions
              </span>
            ) : connectionStatus === 'connecting' ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-cyber-400 animate-spin" />
                Connecting to Binance...
              </span>
            ) : connectionStatus === 'error' ? (
              <span className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-neon-red" />
                Connection failed
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-neon-orange" />
                Demo mode • Connect Binance to see real positions
              </span>
            )}
          </motion.p>
        </div>

        <div className="flex items-center gap-3">
          {/* Auto-refresh indicator */}
          {!useMockData && connectionStatus === 'connected' && (
            <div className="flex items-center gap-2 px-3 py-2 bg-dark-100/50 rounded-lg border border-cyber-500/20">
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`p-1 rounded ${autoRefresh ? 'text-neon-green' : 'text-gray-500'}`}
                title={autoRefresh ? 'Pause auto-refresh' : 'Enable auto-refresh'}
              >
                {autoRefresh ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              {autoRefresh && (
                <span className="text-xs font-mono text-gray-400">
                  {nextRefreshIn}s
                </span>
              )}
              {lastUpdated && (
                <span className="text-xs text-gray-500 hidden sm:inline">
                  Updated {lastUpdated.toLocaleTimeString()}
                </span>
              )}
            </div>
          )}

          {!useMockData && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => loadPositions()}
              disabled={isLoading}
              className="btn-cyber flex items-center gap-2"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </motion.button>
          )}

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowSettings(!showSettings)}
            className={`btn-cyber flex items-center gap-2 ${showSettings ? 'border-cyber-400' : ''}`}
          >
            <Settings className="w-4 h-4" />
            Settings
          </motion.button>
        </div>
      </div>

      {/* Settings Panel */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-card p-6"
          >
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Server className="w-5 h-5 text-cyber-400" />
              Connection Settings
            </h3>

            {/* Backend Status */}
            <div className={`p-4 rounded-lg mb-4 ${
              backendConfigured === true ? 'bg-neon-green/10 border border-neon-green/30' :
              backendConfigured === false ? 'bg-neon-orange/10 border border-neon-orange/30' :
              'bg-dark-100/50 border border-cyber-500/20'
            }`}>
              {backendConfigured === null ? (
                <div className="flex items-center gap-3">
                  <Loader2 className="w-5 h-5 text-cyber-400 animate-spin" />
                  <span className="text-gray-400">Checking backend status...</span>
                </div>
              ) : backendConfigured ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="w-5 h-5 text-neon-green" />
                    <div>
                      <p className="text-neon-green font-semibold">Backend Configured</p>
                      <p className="text-sm text-gray-400">API keys are securely stored on server</p>
                    </div>
                  </div>
                  {isTestnet && (
                    <span className="px-2 py-1 rounded bg-neon-orange/20 text-neon-orange text-xs font-semibold">
                      TESTNET
                    </span>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-3 mb-3">
                    <AlertTriangle className="w-5 h-5 text-neon-orange" />
                    <div>
                      <p className="text-neon-orange font-semibold">Backend Not Configured</p>
                      <p className="text-sm text-gray-400">API keys not set up on server</p>
                    </div>
                  </div>
                  <div className="bg-dark-200/50 rounded-lg p-3 text-sm">
                    <p className="text-gray-400 mb-2">To connect your Binance account:</p>
                    <ol className="list-decimal list-inside space-y-1 text-gray-500 text-xs">
                      <li>Create a <code className="bg-dark-100 px-1 rounded">.env</code> file in the project root</li>
                      <li>Add your API keys:
                        <pre className="mt-1 p-2 bg-dark-100 rounded text-cyber-400 overflow-x-auto">
{`BINANCE_API_KEY=your_api_key
BINANCE_SECRET_KEY=your_secret_key`}
                        </pre>
                      </li>
                      <li>Restart the backend: <code className="bg-dark-100 px-1 rounded">python binance_server.py</code></li>
                    </ol>
                  </div>
                </div>
              )}
            </div>

            {/* Mode Toggle */}
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useMockData}
                  onChange={(e) => {
                    if (e.target.checked) {
                      handleSwitchToDemo()
                    } else if (backendConfigured) {
                      handleConnectLive()
                    }
                  }}
                  disabled={!backendConfigured && !useMockData}
                  className="w-4 h-4 accent-cyber-500"
                />
                <span className="text-sm text-gray-400">Use Demo Data</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoRefresh}
                  onChange={(e) => setAutoRefresh(e.target.checked)}
                  className="w-4 h-4 accent-cyber-500"
                />
                <span className="text-sm text-gray-400">Auto-refresh</span>
              </label>

              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-gray-500" />
                <select
                  value={refreshInterval}
                  onChange={(e) => setRefreshInterval(Number(e.target.value))}
                  className="px-2 py-1 bg-dark-100/50 border border-cyber-500/20 rounded text-sm text-gray-400"
                >
                  <option value={10}>10s</option>
                  <option value={30}>30s</option>
                  <option value={60}>1m</option>
                  <option value={300}>5m</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              {backendConfigured && !useMockData && connectionStatus !== 'connected' && (
                <button 
                  onClick={loadPositions} 
                  disabled={isLoading}
                  className="btn-primary flex items-center gap-2"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Zap className="w-4 h-4" />
                  )}
                  Connect Now
                </button>
              )}
              {backendConfigured && (
                <button
                  onClick={() => checkBackend()}
                  className="btn-cyber flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh Status
                </button>
              )}
            </div>

            <p className="text-xs text-gray-600 mt-4">
              🔒 Your API keys are stored securely on the server as environment variables.
              <br />
              📖 They are never exposed to the browser or transmitted over the network.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4 border border-neon-red/30 bg-neon-red/5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-neon-red flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-neon-red font-semibold">Connection Error</p>
              <p className="text-sm text-gray-400 mt-1">{error}</p>
              {error.includes('Connection failed') && (
                <p className="text-sm text-gray-500 mt-2">
                  Make sure the backend is running: <code className="bg-dark-200 px-2 py-0.5 rounded">python binance_server.py</code>
                </p>
              )}
              <button 
                onClick={handleSwitchToDemo}
                className="text-sm text-cyber-400 hover:underline mt-2"
              >
                Switch to demo mode
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Portfolio Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-4"
        >
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="w-4 h-4 text-cyber-400" />
            <span className="text-xs text-gray-500">Total Value</span>
          </div>
          <p className="text-2xl font-display font-bold text-white">{formatCurrency(stats.totalValue)}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-4"
        >
          <div className="flex items-center gap-2 mb-1">
            <Percent className="w-4 h-4 text-cyber-400" />
            <span className="text-xs text-gray-500">24H Change</span>
          </div>
          <p className={`text-2xl font-display font-bold ${stats.weighted24hChange >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
            {stats.weighted24hChange >= 0 ? '+' : ''}{stats.weighted24hChange.toFixed(2)}%
          </p>
          <p className={`text-xs ${stats.total24hPnl >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
            {stats.total24hPnl >= 0 ? '+' : ''}{formatCurrency(stats.total24hPnl)}
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-4"
        >
          <div className="flex items-center gap-2 mb-1">
            <Wallet className="w-4 h-4 text-gray-500" />
            <span className="text-xs text-gray-500">Positions</span>
          </div>
          <p className="text-2xl font-display font-bold text-white">{positions.length}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-4 border-l-2 border-l-neon-green"
        >
          <div className="flex items-center gap-2 mb-1">
            <Hand className="w-4 h-4 text-neon-green" />
            <span className="text-xs text-gray-500">HOLD</span>
          </div>
          <p className="text-2xl font-display font-bold text-neon-green">{stats.holdCount}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-4 border-l-2 border-l-neon-orange"
        >
          <div className="flex items-center gap-2 mb-1">
            <ScaleIcon className="w-4 h-4 text-neon-orange" />
            <span className="text-xs text-gray-500">SCALE OUT</span>
          </div>
          <p className="text-2xl font-display font-bold text-neon-orange">{stats.scaleOutCount}</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-4 border-l-2 border-l-neon-red"
        >
          <div className="flex items-center gap-2 mb-1">
            <LogOut className="w-4 h-4 text-neon-red" />
            <span className="text-xs text-gray-500">EXIT</span>
          </div>
          <p className="text-2xl font-display font-bold text-neon-red">{stats.exitCount}</p>
        </motion.div>
      </div>

      {/* Positions List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-cyber-400" />
          {useMockData ? 'Demo Positions' : 'Your Positions'}
        </h2>

        {isLoading ? (
          <div className="glass-card p-12 text-center">
            <Loader2 className="w-12 h-12 text-cyber-400 mx-auto mb-4 animate-spin" />
            <p className="text-gray-400">Loading positions from Binance...</p>
          </div>
        ) : positions.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <Wallet className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-400 mb-2">No positions found</h3>
            <p className="text-gray-500">
              {backendConfigured ? 'No crypto holdings in your Binance account' : 'Configure the backend to see your positions'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {positions.map((position, index) => {
              const phase = position.scannerMatch?.phase
              const phaseConf = phase ? phaseConfig[phase] : null
              const PhaseIcon = phaseConf?.icon

              return (
                <motion.div
                  key={position.symbol}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`glass-card p-5 ${
                    phase === 'HOLD' ? 'border-l-4 border-l-neon-green' :
                    phase === 'SCALE_OUT' ? 'border-l-4 border-l-neon-orange' :
                    phase === 'EXIT' ? 'border-l-4 border-l-neon-red' : ''
                  }`}
                >
                  {/* 24H Change Banner */}
                  {(() => {
                    const change = position.change24h || 0
                    return (
                      <div className={`flex items-center justify-between p-3 rounded-lg mb-4 ${
                        change > 0 ? 'bg-neon-green/10 border border-neon-green/30' :
                        change < 0 ? 'bg-neon-red/10 border border-neon-red/30' :
                        'bg-gray-500/10 border border-gray-500/30'
                      }`}>
                        <div className="flex items-center gap-2">
                          {change > 0 ? (
                            <TrendingUp className="w-5 h-5 text-neon-green" />
                          ) : change < 0 ? (
                            <TrendingDown className="w-5 h-5 text-neon-red" />
                          ) : (
                            <TrendingUp className="w-5 h-5 text-gray-500" />
                          )}
                          <span className={`text-2xl font-display font-bold ${
                            change > 0 ? 'text-neon-green' :
                            change < 0 ? 'text-neon-red' :
                            'text-gray-400'
                          }`}>
                            {change > 0 ? '+' : ''}{change.toFixed(2)}%
                          </span>
                        </div>
                        <span className="text-xs text-gray-500">24H Change</span>
                      </div>
                    )
                  })()}

                  {/* Phase Badge */}
                  {phaseConf && PhaseIcon && (
                    <div className={`${phaseConf.bgColor} ${phaseConf.borderColor} border rounded-lg p-2 mb-4`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <PhaseIcon className={`w-4 h-4 ${phaseConf.textColor}`} />
                          <span className={`font-bold text-sm ${phaseConf.textColor}`}>{phaseConf.label}</span>
                        </div>
                        {position.scannerMatch && (
                          <span className={`text-xs font-mono ${phaseConf.textColor}`}>
                            Day {position.scannerMatch.days_since_breakout}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Position Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold font-display tracking-wider text-white">
                        {position.asset}
                      </h3>
                      <p className="text-xs text-gray-500">{position.symbol}</p>
                    </div>
                  </div>

                  {/* Position Details */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <p className="text-xs text-gray-500">Quantity</p>
                      <p className="font-mono text-white">{formatNumber(position.quantity, 4)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Value</p>
                      <p className="font-mono text-white">{formatCurrency(position.value)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Current Price</p>
                      <p className="font-mono text-white">${formatNumber(position.currentPrice, 8)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">24H Change</p>
                      <p className={`font-mono ${(position.change24h || 0) >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                        {(position.change24h || 0) >= 0 ? '+' : ''}{(position.change24h || 0).toFixed(2)}%
                      </p>
                    </div>
                  </div>

                  {/* Scanner Match Info */}
                  {position.scannerMatch && (
                    <div className="p-3 rounded-lg bg-dark-100/30 border border-cyber-500/10 mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-cyber-400" />
                          <span className="text-xs text-gray-400">Breakout</span>
                        </div>
                        <span className="font-mono text-sm text-white">
                          {new Date(position.scannerMatch.confirmed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-gray-400">Scale Out</span>
                        <span className="font-mono text-xs text-gray-300">
                          P60: Day {position.scannerMatch.time_to_peak.p60_days} • P75: Day {position.scannerMatch.time_to_peak.p75_days}
                        </span>
                      </div>
                      {/* Progress Bar */}
                      <div className="h-2 bg-dark-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all ${
                            phase === 'HOLD' ? 'bg-neon-green' :
                            phase === 'SCALE_OUT' ? 'bg-neon-orange' :
                            'bg-neon-red'
                          }`}
                          style={{ 
                            width: `${Math.min((position.scannerMatch.days_since_breakout / position.scannerMatch.time_to_peak.p85_days) * 100, 100)}%` 
                          }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Action Button */}
                  <Link
                    to={`/backtest/${position.asset}`}
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg
                             bg-cyber-500/10 border border-cyber-500/30 text-cyber-400 text-sm font-medium
                             hover:bg-cyber-500/20 hover:border-cyber-500/50 transition-all"
                  >
                    <BarChart3 className="w-4 h-4" />
                    View Backtest
                  </Link>
                </motion.div>
              )
            })}
          </div>
        )}
      </div>

      {/* Warning for EXIT positions */}
      {stats.exitCount > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="glass-card p-4 border border-neon-red/30 bg-neon-red/5"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-6 h-6 text-neon-red" />
            <div>
              <p className="text-neon-red font-semibold">
                {stats.exitCount} position{stats.exitCount > 1 ? 's' : ''} in EXIT phase
              </p>
              <p className="text-sm text-gray-400">
                These positions have passed their optimal sell window. Consider closing them.
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
