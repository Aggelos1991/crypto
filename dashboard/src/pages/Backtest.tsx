import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  BarChart3, 
  ArrowLeft,
  Play,
  TrendingUp,
  TrendingDown,
  Clock,
  Target,
  AlertTriangle,
  Calendar,
  Percent,
  Zap,
  Wallet
} from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts'
import { useBacktest } from '../hooks/useApi'
import { mockSignals } from '../services/api'
import { fetchBinancePositions, checkBackendStatus } from '../services/binance'
import type { BinancePosition } from '../types'

export default function Backtest() {
  const { symbol: urlSymbol } = useParams<{ symbol: string }>()
  const [selectedSymbol, setSelectedSymbol] = useState(urlSymbol || '')
  const { result, isLoading, backtest, clear } = useBacktest()
  const [userPosition, setUserPosition] = useState<BinancePosition | null>(null)

  // Load user position for this symbol and refresh every 30s
  useEffect(() => {
    const loadPosition = async () => {
      if (!selectedSymbol) return
      
      try {
        // Check if backend is configured
        const status = await checkBackendStatus()
        if (status.configured) {
          const positions = await fetchBinancePositions()
          const asset = selectedSymbol.replace('USDT', '').replace('BUSD', '').toUpperCase()
          const position = positions.find(p => p.asset.toUpperCase() === asset)
          setUserPosition(position || null)
        }
      } catch (err) {
        console.error('Failed to load position:', err)
      }
    }
    
    loadPosition()
    
    // Auto-refresh position every 30 seconds
    const interval = setInterval(loadPosition, 30000)
    return () => clearInterval(interval)
  }, [selectedSymbol])

  useEffect(() => {
    if (urlSymbol && urlSymbol !== selectedSymbol) {
      setSelectedSymbol(urlSymbol)
      backtest(urlSymbol)
    }
  }, [urlSymbol])

  const handleRun = () => {
    if (selectedSymbol) {
      backtest(selectedSymbol)
    }
  }

  // Generate time to peak distribution chart data
  const timeToPeakData = result ? [
    { name: 'Median', days: result.time_to_peak.median_days, color: '#00d4ff' },
    { name: 'P60', days: result.time_to_peak.p60_days, color: '#9d00ff' },
    { name: 'P75', days: result.time_to_peak.p75_days, color: '#ff00ff' },
    { name: 'P85', days: result.time_to_peak.p85_days, color: '#ff6600' },
  ] : []

  // Generate probability curve data
  const probabilityData = result ? Array.from({ length: 40 }, (_, i) => {
    const day = i + 1
    const median = result.time_to_peak.median_days
    const probability = Math.exp(-0.5 * Math.pow((day - median) / 8, 2)) * 100
    return { day, probability: Math.round(probability) }
  }) : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link 
            to="/" 
            className="p-2 rounded-lg bg-dark-100/50 border border-cyber-500/20 
                     hover:border-cyber-500/50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-400" />
          </Link>
          <div>
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-3xl font-display font-bold tracking-wider text-white flex items-center gap-3"
            >
              <BarChart3 className="w-8 h-8 text-cyber-400" />
              Backtest
            </motion.h1>
            <p className="text-gray-500">Historical performance analysis</p>
          </div>
        </div>
      </div>

      {/* Symbol Input */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card p-6"
      >
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label className="block text-sm text-gray-400 mb-2">Symbol</label>
            <div className="flex gap-3">
              <input
                type="text"
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value.toUpperCase())}
                placeholder="Enter symbol (e.g., PEPE)"
                className="flex-1 px-4 py-3 bg-dark-100/50 border border-cyber-500/20 rounded-lg
                         text-white font-mono uppercase placeholder:text-gray-600 placeholder:normal-case
                         focus:border-cyber-500/50 focus:outline-none transition-colors"
              />
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleRun}
                disabled={!selectedSymbol || isLoading}
                className="btn-primary flex items-center gap-2 px-6"
              >
                <Play className={`w-4 h-4 ${isLoading ? 'animate-pulse' : ''}`} />
                {isLoading ? 'Running...' : 'Run Backtest'}
              </motion.button>
            </div>
          </div>
        </div>

        {/* Quick Select */}
        <div className="mt-4">
          <p className="text-xs text-gray-500 mb-2">Quick select from scanner:</p>
          <div className="flex flex-wrap gap-2">
            {mockSignals.slice(0, 6).map(s => (
              <button
                key={s.symbol}
                onClick={() => {
                  setSelectedSymbol(s.symbol)
                  backtest(s.symbol)
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-mono transition-all
                  ${selectedSymbol === s.symbol 
                    ? 'bg-cyber-500/30 text-cyber-400 border border-cyber-500/50' 
                    : 'bg-dark-100/50 text-gray-400 border border-transparent hover:border-cyber-500/20'
                  }`}
              >
                {s.symbol}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* User Position Banner */}
      {userPosition && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-5 border-l-4 border-l-neon-purple bg-neon-purple/5"
        >
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-neon-purple/20">
                <Wallet className="w-5 h-5 text-neon-purple" />
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">Your Position</p>
                <p className="text-lg font-display font-bold text-white">
                  {userPosition.quantity.toLocaleString()} {userPosition.asset}
                </p>
              </div>
            </div>
            
            <div className="flex gap-6 items-center">
              <div className="text-center">
                <p className="text-xs text-gray-500">Value</p>
                <p className="font-mono font-bold text-white">${userPosition.value.toFixed(2)}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500">24H Change</p>
                <p className={`text-2xl font-mono font-bold ${(userPosition.change24h || 0) >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
                  {(userPosition.change24h || 0) >= 0 ? '+' : ''}{(userPosition.change24h || 0).toFixed(2)}%
                </p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Results */}
      {result && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-5"
            >
              <div className="flex items-center gap-2 mb-2">
                <Target className="w-4 h-4 text-neon-green" />
                <span className="text-xs text-gray-500 uppercase">Win Rate</span>
              </div>
              <p className="text-3xl font-display font-bold text-neon-green">
                {(result.win_rate * 100).toFixed(0)}%
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-5"
            >
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-cyber-400" />
                <span className="text-xs text-gray-500 uppercase">Avg Gain</span>
              </div>
              <p className="text-3xl font-display font-bold text-cyber-400">
                +{result.avg_gain_pct.toFixed(1)}%
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-5"
            >
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-4 h-4 text-neon-purple" />
                <span className="text-xs text-gray-500 uppercase">Max Gain</span>
              </div>
              <p className="text-3xl font-display font-bold text-neon-purple">
                +{result.max_gain_pct.toFixed(1)}%
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="glass-card p-5"
            >
              <div className="flex items-center gap-2 mb-2">
                <TrendingDown className="w-4 h-4 text-neon-red" />
                <span className="text-xs text-gray-500 uppercase">Max Drawdown</span>
              </div>
              <p className="text-3xl font-display font-bold text-neon-red">
                {result.max_drawdown_pct.toFixed(1)}%
              </p>
            </motion.div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Time to Peak Chart */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="chart-container"
            >
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-cyber-400" />
                Time to Peak Distribution
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={timeToPeakData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <XAxis 
                    dataKey="name" 
                    tick={{ fill: '#9ca3af', fontSize: 12 }}
                    axisLine={{ stroke: '#00d4ff20' }}
                    tickLine={false}
                  />
                  <YAxis 
                    tick={{ fill: '#9ca3af', fontSize: 12 }}
                    axisLine={{ stroke: '#00d4ff20' }}
                    tickLine={false}
                    label={{ value: 'Days', angle: -90, position: 'insideLeft', fill: '#6b7280', fontSize: 11 }}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-card px-4 py-2 border border-cyber-500/30">
                            <p className="text-sm font-medium text-white">{payload[0].payload.name}</p>
                            <p className="text-lg font-bold text-cyber-400">{payload[0].value} days</p>
                          </div>
                        )
                      }
                      return null
                    }}
                    cursor={{ fill: 'rgba(0, 212, 255, 0.1)' }}
                  />
                  <Bar dataKey="days" radius={[4, 4, 0, 0]}>
                    {timeToPeakData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>

            {/* Peak Probability Curve */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="chart-container"
            >
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Percent className="w-5 h-5 text-neon-purple" />
                Peak Probability by Day
              </h3>
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={probabilityData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorProb" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#9d00ff" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#9d00ff" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="day" 
                    tick={{ fill: '#9ca3af', fontSize: 12 }}
                    axisLine={{ stroke: '#00d4ff20' }}
                    tickLine={false}
                    label={{ value: 'Day', position: 'insideBottom', offset: -5, fill: '#6b7280', fontSize: 11 }}
                  />
                  <YAxis 
                    tick={{ fill: '#9ca3af', fontSize: 12 }}
                    axisLine={{ stroke: '#00d4ff20' }}
                    tickLine={false}
                    domain={[0, 100]}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-card px-4 py-2 border border-cyber-500/30">
                            <p className="text-sm font-medium text-white">Day {payload[0].payload.day}</p>
                            <p className="text-lg font-bold text-neon-purple">{payload[0].value}% probability</p>
                          </div>
                        )
                      }
                      return null
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="probability" 
                    stroke="#9d00ff" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorProb)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </motion.div>
          </div>

          {/* Strategy Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-neon-green" />
                Optimal Exit Window
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-lg bg-neon-green/5 border border-neon-green/20">
                  <span className="text-gray-300">Sell Window</span>
                  <span className="text-xl font-mono font-bold text-neon-green">{result.sell_window}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Period</span>
                  <span className="font-mono text-gray-300">{result.period_days} days</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Exit Logic</span>
                  <span className="font-mono text-cyber-400">{result.exit_logic.replace(/_/g, ' ')}</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="glass-card p-6"
            >
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-neon-orange" />
                Risk Assessment
              </h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-500">Risk/Reward Ratio</span>
                    <span className="text-gray-300 font-mono">
                      1:{(result.avg_gain_pct / Math.abs(result.max_drawdown_pct)).toFixed(1)}
                    </span>
                  </div>
                  <div className="h-2 bg-dark-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-neon-green to-cyber-500 rounded-full"
                      style={{ width: `${Math.min((result.avg_gain_pct / (result.avg_gain_pct + Math.abs(result.max_drawdown_pct))) * 100, 100)}%` }}
                    />
                  </div>
                </div>
                <p className="text-xs text-gray-500">
                  Based on {result.period_days}-day historical data. Past performance does not guarantee future results.
                </p>
              </div>
            </motion.div>
          </div>

          {/* CLI Command */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="glass-card p-4 flex items-center gap-4"
          >
            <div className="p-2 rounded-lg bg-dark-100">
              <code className="text-cyber-400 text-sm">$</code>
            </div>
            <div>
              <p className="text-sm text-gray-400">Run from command line:</p>
              <code className="text-cyber-400 font-mono text-sm">python main.py backtest --symbol {result.symbol}</code>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Empty State */}
      {!result && !isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16"
        >
          <BarChart3 className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-400 mb-2">No backtest results</h3>
          <p className="text-gray-500">Enter a symbol above and click "Run Backtest" to see historical analysis</p>
        </motion.div>
      )}
    </div>
  )
}
