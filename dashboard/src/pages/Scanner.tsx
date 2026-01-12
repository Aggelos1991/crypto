import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Scan, 
  LayoutGrid,
  List,
  RefreshCw,
  SlidersHorizontal,
  Zap,
  TrendingDown,
  Target,
  Clock,
  Filter,
  ChevronDown,
  CheckCircle,
  Radio,
  Wallet,
  Star
} from 'lucide-react'
import { useScanner, useBreakoutScanner } from '../hooks/useApi'
import type { ViewMode, SortField, SortOrder, BinancePosition } from '../types'
import SignalCard from '../components/SignalCard'
import SignalTable from '../components/SignalTable'
import BreakoutCard from '../components/BreakoutCard'
import { fetchBinancePositions, checkBackendStatus } from '../services/binance'

const TOP_OPTIONS = [3, 5, 10, 15, 20, 30, 50]

type ScanMode = 'pre_breakout' | 'breakout_confirmed'
type PositionFilter = 'all' | 'my_positions'

export default function Scanner() {
  const { signals: preBreakoutSignals, status: preBreakoutStatus, scan: scanPreBreakout } = useScanner()
  const { signals: breakoutSignals, status: breakoutStatus, scan: scanBreakout } = useBreakoutScanner()
  
  const [scanMode, setScanMode] = useState<ScanMode>('pre_breakout')
  const [viewMode, setViewMode] = useState<ViewMode>('grid')
  const [topN, setTopN] = useState(20)
  const [minScore, setMinScore] = useState(50)
  const [sortField, setSortField] = useState<SortField>('pre_breakout_score')
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc')
  const [showFilters, setShowFilters] = useState(false)
  const [positionFilter, setPositionFilter] = useState<PositionFilter>('all')
  
  // User's Binance positions
  const [userPositions, setUserPositions] = useState<BinancePosition[]>([])
  const [positionsLoaded, setPositionsLoaded] = useState(false)

  // Load user positions on mount and refresh every 30s
  useEffect(() => {
    const loadPositions = async () => {
      try {
        // Check if backend is configured
        const status = await checkBackendStatus()
        if (status.configured) {
          const positions = await fetchBinancePositions()
          setUserPositions(positions)
        }
      } catch (err) {
        console.error('Failed to load positions:', err)
      }
      setPositionsLoaded(true)
    }
    
    loadPositions()
    
    // Auto-refresh positions every 30 seconds
    const interval = setInterval(loadPositions, 30000)
    return () => clearInterval(interval)
  }, [])

  // Get user's position symbols (without USDT suffix)
  const userSymbols = useMemo(() => {
    return new Set(userPositions.map(p => p.asset.toUpperCase()))
  }, [userPositions])

  // Current status based on mode
  const status = scanMode === 'pre_breakout' ? preBreakoutStatus : breakoutStatus

  // Handle scan based on mode
  const handleScan = () => {
    if (scanMode === 'pre_breakout') {
      scanPreBreakout(topN)
    } else {
      scanBreakout(topN)
    }
  }

  // Check if signal matches user position
  const isUserPosition = (symbol: string) => {
    const asset = symbol.replace('USDT', '').replace('BUSD', '').toUpperCase()
    return userSymbols.has(asset)
  }

  // Get position data for a symbol
  const getPositionData = (symbol: string): BinancePosition | undefined => {
    const asset = symbol.replace('USDT', '').replace('BUSD', '').toUpperCase()
    return userPositions.find(p => p.asset.toUpperCase() === asset)
  }

  const filteredAndSorted = useMemo(() => {
    if (scanMode !== 'pre_breakout') return []
    
    let result = preBreakoutSignals.filter(s => s.pre_breakout_score >= minScore)
    
    // Filter by user positions if selected
    if (positionFilter === 'my_positions') {
      result = result.filter(s => isUserPosition(s.symbol))
    }
    
    result.sort((a, b) => {
      // Sort user positions first
      const aIsUser = isUserPosition(a.symbol)
      const bIsUser = isUserPosition(b.symbol)
      if (aIsUser && !bIsUser) return -1
      if (!aIsUser && bIsUser) return 1
      
      let aVal: number | string = a[sortField]
      let bVal: number | string = b[sortField]
      
      // Handle expected_move_pct string comparison
      if (sortField === 'expected_move_pct') {
        const getMax = (s: string) => parseInt(s.split('-')[1]) || 0
        aVal = getMax(aVal as string)
        bVal = getMax(bVal as string)
      }
      
      const modifier = sortOrder === 'asc' ? 1 : -1
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return (aVal - bVal) * modifier
      }
      return 0
    })
    
    return result
  }, [preBreakoutSignals, minScore, sortField, sortOrder, scanMode, positionFilter, userSymbols])

  // Filter breakout signals
  const filteredBreakoutSignals = useMemo(() => {
    if (positionFilter === 'my_positions') {
      return breakoutSignals.filter(s => isUserPosition(s.symbol))
    }
    // Sort user positions first
    return [...breakoutSignals].sort((a, b) => {
      const aIsUser = isUserPosition(a.symbol)
      const bIsUser = isUserPosition(b.symbol)
      if (aIsUser && !bIsUser) return -1
      if (!aIsUser && bIsUser) return 1
      return 0
    })
  }, [breakoutSignals, positionFilter, userSymbols])

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('desc')
    }
  }

  // Count positions in signals
  const positionsInPreBreakout = preBreakoutSignals.filter(s => isUserPosition(s.symbol)).length
  const positionsInBreakout = breakoutSignals.filter(s => isUserPosition(s.symbol)).length

  // Stats for pre-breakout mode
  const stats = useMemo(() => {
    const highScore = filteredAndSorted.filter(s => s.pre_breakout_score >= 75).length
    const strongPullback = filteredAndSorted.filter(s => s.change_30d < -25).length
    const tightCoil = filteredAndSorted.filter(s => s.range_24h_pct < 6).length
    const avgScore = filteredAndSorted.length > 0 
      ? filteredAndSorted.reduce((a, s) => a + s.pre_breakout_score, 0) / filteredAndSorted.length 
      : 0
    return { highScore, strongPullback, tightCoil, avgScore }
  }, [filteredAndSorted])

  // Stats for breakout mode - by phase
  const breakoutStats = useMemo(() => {
    const signals = filteredBreakoutSignals
    const hold = signals.filter(s => s.peak_probability === 'LOW').length
    const scaleOut = signals.filter(s => s.peak_probability === 'MEDIUM').length
    const exit = signals.filter(s => s.peak_probability === 'HIGH').length
    const total = signals.length
    return { hold, scaleOut, exit, total }
  }, [filteredBreakoutSignals])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 mb-2"
          >
            <div className="relative">
              {scanMode === 'pre_breakout' ? (
                <Radio className="w-8 h-8 text-cyber-400" />
              ) : (
                <CheckCircle className="w-8 h-8 text-neon-green" />
              )}
              {status.isScanning && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-neon-green rounded-full animate-ping" />
              )}
            </div>
            <h1 className="text-3xl font-display font-bold tracking-wider text-white">
              {scanMode === 'pre_breakout' ? (
                <>Pre-Breakout <span className="text-gradient">Scanner</span></>
              ) : (
                <>Breakout <span className="text-neon-green">Confirmed</span></>
              )}
            </h1>
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-gray-400"
          >
            {scanMode === 'pre_breakout' 
              ? `${preBreakoutStatus.signalsFound} pre-breakout signals detected`
              : `${breakoutStatus.signalsFound} confirmed breakouts detected`
            }
            {userPositions.length > 0 && (
              <span className="text-neon-purple ml-2">
                • {scanMode === 'pre_breakout' ? positionsInPreBreakout : positionsInBreakout} match your positions
              </span>
            )}
          </motion.p>
        </div>

        <div className="flex items-center gap-3">
          {/* Top N Selector */}
          <div className="relative">
            <select
              value={topN}
              onChange={(e) => setTopN(Number(e.target.value))}
              className="appearance-none px-4 py-2.5 pr-10 bg-dark-100/50 border border-cyber-500/30 rounded-lg
                       text-cyber-400 font-mono text-sm cursor-pointer
                       hover:border-cyber-500/50 focus:border-cyber-500/50 focus:outline-none transition-colors"
            >
              {TOP_OPTIONS.map(n => (
                <option key={n} value={n} className="bg-dark-500 text-white">
                  Top {n}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-cyber-400 pointer-events-none" />
          </div>

          {/* Scan Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleScan}
            disabled={status.isScanning}
            className="btn-primary flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${status.isScanning ? 'animate-spin' : ''}`} />
            {status.isScanning ? 'Scanning...' : 'Run Scan'}
          </motion.button>

          {/* Filter Toggle (only for pre-breakout) */}
          {scanMode === 'pre_breakout' && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-cyber flex items-center gap-2 ${showFilters ? 'border-cyber-400' : ''}`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </motion.button>
          )}

          {/* View Toggle */}
          <div className="flex items-center bg-dark-100/50 rounded-lg p-1 border border-cyber-500/20">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded-lg transition-all ${
                viewMode === 'grid' 
                  ? 'bg-cyber-500/20 text-cyber-400' 
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded-lg transition-all ${
                viewMode === 'table' 
                  ? 'bg-cyber-500/20 text-cyber-400' 
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Scan Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setScanMode('pre_breakout')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium transition-all ${
            scanMode === 'pre_breakout'
              ? 'bg-cyber-500/20 text-cyber-400 border border-cyber-500/50 shadow-glow-cyan'
              : 'bg-dark-100/50 text-gray-400 border border-transparent hover:border-cyber-500/20'
          }`}
        >
          <Radio className="w-4 h-4" />
          Pre-Breakout
          <span className={`px-2 py-0.5 rounded-full text-xs font-mono ${
            scanMode === 'pre_breakout' ? 'bg-cyber-500/30' : 'bg-dark-200'
          }`}>
            {preBreakoutSignals.length}
          </span>
        </button>
        <button
          onClick={() => setScanMode('breakout_confirmed')}
          className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium transition-all ${
            scanMode === 'breakout_confirmed'
              ? 'bg-neon-green/20 text-neon-green border border-neon-green/50 shadow-glow-green'
              : 'bg-dark-100/50 text-gray-400 border border-transparent hover:border-neon-green/20'
          }`}
        >
          <CheckCircle className="w-4 h-4" />
          Breakout Confirmed
          <span className={`px-2 py-0.5 rounded-full text-xs font-mono ${
            scanMode === 'breakout_confirmed' ? 'bg-neon-green/30' : 'bg-dark-200'
          }`}>
            {breakoutSignals.length}
          </span>
        </button>

        {/* My Positions Filter */}
        {userPositions.length > 0 && (
          <>
            <div className="w-px bg-cyber-500/20 mx-2" />
            <button
              onClick={() => setPositionFilter(positionFilter === 'all' ? 'my_positions' : 'all')}
              className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium transition-all ${
                positionFilter === 'my_positions'
                  ? 'bg-neon-purple/20 text-neon-purple border border-neon-purple/50 shadow-glow-purple'
                  : 'bg-dark-100/50 text-gray-400 border border-transparent hover:border-neon-purple/20'
              }`}
            >
              <Wallet className="w-4 h-4" />
              My Positions Only
              <span className={`px-2 py-0.5 rounded-full text-xs font-mono ${
                positionFilter === 'my_positions' ? 'bg-neon-purple/30' : 'bg-dark-200'
              }`}>
                {userPositions.length}
              </span>
            </button>
          </>
        )}
      </div>

      {/* Stats Row - Different for each mode */}
      {scanMode === 'pre_breakout' ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-neon-green/10">
                <Zap className="w-5 h-5 text-neon-green" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-white">{stats.highScore}</p>
                <p className="text-xs text-gray-500">High Score (75+)</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-neon-red/10">
                <TrendingDown className="w-5 h-5 text-neon-red" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-white">{stats.strongPullback}</p>
                <p className="text-xs text-gray-500">Strong Pullback (-25%)</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyber-500/10">
                <Target className="w-5 h-5 text-cyber-400" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-white">{stats.tightCoil}</p>
                <p className="text-xs text-gray-500">Tight Coil (&lt;6%)</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-neon-purple/10">
                <Wallet className="w-5 h-5 text-neon-purple" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-white">{positionsInPreBreakout}</p>
                <p className="text-xs text-gray-500">Your Positions</p>
              </div>
            </div>
          </motion.div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyber-500/10">
                <CheckCircle className="w-5 h-5 text-cyber-400" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-white">{breakoutStats.total}</p>
                <p className="text-xs text-gray-500">Active Positions</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-4 border-l-2 border-l-neon-green"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-neon-green/10">
                <Zap className="w-5 h-5 text-neon-green" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-neon-green">{breakoutStats.hold}</p>
                <p className="text-xs text-gray-500">HOLD Phase</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-4 border-l-2 border-l-neon-orange"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-neon-orange/10">
                <Target className="w-5 h-5 text-neon-orange" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-neon-orange">{breakoutStats.scaleOut}</p>
                <p className="text-xs text-gray-500">SCALE OUT Phase</p>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-4 border-l-2 border-l-neon-purple"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-neon-purple/10">
                <Wallet className="w-5 h-5 text-neon-purple" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-neon-purple">{positionsInBreakout}</p>
                <p className="text-xs text-gray-500">Your Positions</p>
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="glass-card p-6"
          >
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <label className="block text-sm text-gray-400 mb-2">
                  Minimum Score: <span className="text-cyber-400 font-bold font-mono">{minScore}</span>
                </label>
                <input
                  type="range"
                  min="50"
                  max="90"
                  step="5"
                  value={minScore}
                  onChange={(e) => setMinScore(Number(e.target.value))}
                  className="w-48 accent-cyber-500"
                />
                <div className="flex justify-between text-xs text-gray-600 mt-1 w-48">
                  <span>50</span>
                  <span>90</span>
                </div>
              </div>
              <div className="h-12 w-px bg-cyber-500/20 hidden md:block" />
              <div className="text-sm text-gray-400">
                Showing <span className="text-cyber-400 font-bold">{filteredAndSorted.length}</span> of {preBreakoutSignals.length} signals
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Signals - Different display for each mode */}
      <AnimatePresence mode="wait">
        {scanMode === 'pre_breakout' ? (
          // Pre-Breakout Mode
          filteredAndSorted.length === 0 ? (
            <motion.div
              key="empty-prebreakout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <Filter className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-400 mb-2">No signals found</h3>
              <p className="text-gray-500">Try lowering the minimum score or run a new scan</p>
            </motion.div>
          ) : viewMode === 'grid' ? (
            <motion.div
              key="grid-prebreakout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
              {filteredAndSorted.map((signal, index) => (
                <SignalCard 
                  key={signal.symbol} 
                  signal={signal} 
                  index={index}
                  isUserPosition={isUserPosition(signal.symbol)}
                  positionData={getPositionData(signal.symbol)}
                />
              ))}
            </motion.div>
          ) : (
            <motion.div
              key="table-prebreakout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <SignalTable 
                signals={filteredAndSorted}
                sortField={sortField}
                sortOrder={sortOrder}
                onSort={handleSort}
                userSymbols={userSymbols}
              />
            </motion.div>
          )
        ) : (
          // Breakout Confirmed Mode
          filteredBreakoutSignals.length === 0 ? (
            <motion.div
              key="empty-breakout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <CheckCircle className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-400 mb-2">No confirmed breakouts</h3>
              <p className="text-gray-500">Run a scan to check for active breakouts</p>
            </motion.div>
          ) : (
            <motion.div
              key="grid-breakout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
              {filteredBreakoutSignals.map((signal, index) => (
                <BreakoutCard 
                  key={signal.symbol} 
                  signal={signal} 
                  index={index}
                  isUserPosition={isUserPosition(signal.symbol)}
                  positionData={getPositionData(signal.symbol)}
                />
              ))}
            </motion.div>
          )
        )}
      </AnimatePresence>

      {/* CLI Hint */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="glass-card p-4 flex items-center gap-4"
      >
        <div className="p-2 rounded-lg bg-dark-100">
          <code className={`text-sm ${scanMode === 'pre_breakout' ? 'text-cyber-400' : 'text-neon-green'}`}>$</code>
        </div>
        <div>
          <p className="text-sm text-gray-400">Run from command line:</p>
          <code className={`font-mono text-sm ${scanMode === 'pre_breakout' ? 'text-cyber-400' : 'text-neon-green'}`}>
            python main.py scan --top {topN} {scanMode === 'breakout_confirmed' && '--confirmed'}
          </code>
        </div>
      </motion.div>
    </div>
  )
}
