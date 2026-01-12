import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  Zap, 
  Target,
  BarChart3,
  CheckCircle,
  Calendar,
  Clock,
  TrendingUp,
  AlertTriangle,
  Hand,
  ScaleIcon,
  LogOut,
  Wallet
} from 'lucide-react'
import type { BreakoutSignal, TradingPhase, BinancePosition } from '../types'

interface BreakoutCardProps {
  signal: BreakoutSignal
  index: number
  isUserPosition?: boolean
  positionData?: BinancePosition
}

function formatPrice(price: number): string {
  if (price < 0.0001) return price.toExponential(4)
  if (price < 1) return price.toFixed(6)
  if (price < 100) return price.toFixed(4)
  return price.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

function formatMarketCap(cap: number): string {
  if (cap >= 1e9) return `$${(cap / 1e9).toFixed(2)}B`
  if (cap >= 1e6) return `$${(cap / 1e6).toFixed(0)}M`
  return `$${cap.toLocaleString()}`
}

// Get trading phase from peak probability (matches peak_probability.py)
function getPhase(peakProb: 'LOW' | 'MEDIUM' | 'HIGH'): TradingPhase {
  if (peakProb === 'LOW') return 'HOLD'
  if (peakProb === 'MEDIUM') return 'SCALE_OUT'
  return 'EXIT'
}

export default function BreakoutCard({ signal, index, isUserPosition, positionData }: BreakoutCardProps) {
  const confidenceColor = signal.confidence === 'high' 
    ? 'text-neon-green border-neon-green/30 bg-neon-green/10' 
    : signal.confidence === 'medium'
      ? 'text-cyber-400 border-cyber-500/30 bg-cyber-500/10'
      : 'text-neon-orange border-neon-orange/30 bg-neon-orange/10'

  // Parse confirmation date
  const confirmedDate = new Date(signal.confirmed_at)
  const formattedConfirmDate = confirmedDate.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric',
    year: 'numeric'
  })

  // Get phase from peak probability
  const phase = getPhase(signal.peak_probability)
  const { p60_days, p75_days, p85_days } = signal.time_to_peak
  
  // Calculate scale out window dates
  const scaleOutStart = new Date(confirmedDate)
  scaleOutStart.setDate(confirmedDate.getDate() + p60_days)
  const scaleOutEnd = new Date(confirmedDate)
  scaleOutEnd.setDate(confirmedDate.getDate() + p75_days)

  // Days until phase change
  const daysUntilScaleOut = p60_days - signal.days_since_breakout
  const daysUntilExit = p75_days - signal.days_since_breakout

  // Phase styling
  const phaseConfig = {
    HOLD: {
      color: 'neon-green',
      bgColor: 'bg-neon-green/10',
      borderColor: 'border-neon-green/30',
      textColor: 'text-neon-green',
      icon: Hand,
      label: 'HOLD',
      description: `${daysUntilScaleOut} days until scale out`,
    },
    SCALE_OUT: {
      color: 'neon-orange',
      bgColor: 'bg-neon-orange/10',
      borderColor: 'border-neon-orange/30',
      textColor: 'text-neon-orange',
      icon: ScaleIcon,
      label: 'SCALE OUT',
      description: `${Math.abs(daysUntilExit)} days until exit`,
    },
    EXIT: {
      color: 'neon-red',
      bgColor: 'bg-neon-red/10',
      borderColor: 'border-neon-red/30',
      textColor: 'text-neon-red',
      icon: LogOut,
      label: 'EXIT',
      description: 'High peak probability - close position',
    },
  }

  const currentPhase = phaseConfig[phase]
  const PhaseIcon = currentPhase.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className={`glass-card-hover p-5 border-l-4 relative ${
        phase === 'HOLD' ? 'border-l-neon-green' : 
        phase === 'SCALE_OUT' ? 'border-l-neon-orange' : 
        'border-l-neon-red'
      } ${isUserPosition ? 'ring-2 ring-neon-purple/50 shadow-glow-purple' : ''}`}
    >
      {/* User Position Badge */}
      {isUserPosition && (
        <div className="absolute -top-2 -right-2 p-1.5 rounded-full bg-neon-purple text-white shadow-lg z-10">
          <Wallet className="w-4 h-4" />
        </div>
      )}

      {/* Phase Badge - Prominent */}
      <div className={`${currentPhase.bgColor} ${currentPhase.borderColor} border rounded-lg p-3 mb-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PhaseIcon className={`w-5 h-5 ${currentPhase.textColor}`} />
            <span className={`font-bold font-display tracking-wider ${currentPhase.textColor}`}>
              {currentPhase.label}
            </span>
          </div>
          <span className={`text-xs font-mono ${currentPhase.textColor}`}>
            Day {signal.days_since_breakout}
          </span>
        </div>
        <p className={`text-xs mt-1 ${currentPhase.textColor} opacity-80`}>
          {currentPhase.description}
        </p>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="w-4 h-4 text-neon-green" />
            <span className="text-xs text-gray-500 uppercase tracking-wider">
              Breakout Confirmed
            </span>
          </div>
          <h3 className="text-xl font-bold font-display tracking-wider text-white uppercase">
            {signal.symbol}
          </h3>
          <p className="text-sm text-gray-500">{signal.name}</p>
        </div>
        <span className={`px-2 py-0.5 rounded text-xs font-bold border uppercase ${confidenceColor}`}>
          {signal.confidence}
        </span>
      </div>

      {/* Confirmation Date */}
      <div className="flex items-center justify-between p-2 rounded bg-dark-100/50 mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-cyber-400" />
          <span className="text-xs text-gray-400">Breakout Date</span>
        </div>
        <span className="font-mono text-sm text-white">{formattedConfirmDate}</span>
      </div>

      {/* Price & Market Cap */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs text-gray-500 mb-1">Price</p>
          <p className="text-lg font-mono font-semibold text-white">${formatPrice(signal.price)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">Market Cap</p>
          <p className="text-lg font-mono font-semibold text-white">{formatMarketCap(signal.market_cap)}</p>
        </div>
      </div>

      {/* Key Info */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 flex items-center gap-1">
            <Zap className="w-3 h-3 text-neon-green" />
            Trigger
          </span>
          <span className="font-mono text-neon-green">{signal.trigger}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 flex items-center gap-1">
            <Target className="w-3 h-3 text-cyber-400" />
            Entry Zone
          </span>
          <span className="font-mono text-cyber-400">{signal.entry_zone}</span>
        </div>
      </div>

      {/* Time to Peak Info */}
      <div className="p-3 rounded-lg bg-dark-100/30 border border-cyber-500/10 mb-4">
        <p className="text-xs text-gray-500 mb-2">Scale Out Window (Day {p60_days}–{p75_days})</p>
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-gray-400">
            {scaleOutStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – {scaleOutEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
          <span className={`font-mono font-bold ${currentPhase.textColor}`}>
            P({signal.peak_probability})
          </span>
        </div>
        
        {/* Progress Bar with Phase Markers */}
        <div className="relative h-3 bg-dark-200 rounded-full overflow-hidden">
          {/* P60 marker */}
          <div 
            className="absolute top-0 bottom-0 w-0.5 bg-neon-orange/50 z-10"
            style={{ left: `${(p60_days / p85_days) * 100}%` }}
          />
          {/* P75 marker */}
          <div 
            className="absolute top-0 bottom-0 w-0.5 bg-neon-red/50 z-10"
            style={{ left: `${(p75_days / p85_days) * 100}%` }}
          />
          {/* Progress */}
          <div 
            className={`h-full rounded-full transition-all ${
              phase === 'HOLD' ? 'bg-neon-green' : 
              phase === 'SCALE_OUT' ? 'bg-neon-orange' : 
              'bg-neon-red'
            }`}
            style={{ width: `${Math.min((signal.days_since_breakout / p85_days) * 100, 100)}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] text-gray-600 mt-1">
          <span>Day 1</span>
          <span>P60</span>
          <span>P75</span>
          <span>P85</span>
        </div>
      </div>

      {/* User Position Data */}
      {isUserPosition && positionData && (
        <div className="p-3 rounded-lg bg-neon-purple/10 border border-neon-purple/30 mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-neon-purple" />
              <span className="text-xs font-semibold text-neon-purple uppercase">Your Position</span>
            </div>
            {/* 24H Change */}
            <div className={`text-lg font-bold font-mono ${(positionData.change24h || 0) >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
              {(positionData.change24h || 0) >= 0 ? '+' : ''}{(positionData.change24h || 0).toFixed(2)}%
              <span className="text-[10px] text-gray-500 ml-1">24h</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-gray-500">Quantity</p>
              <p className="font-mono text-white">{positionData.quantity.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-gray-500">Current Value</p>
              <p className="font-mono text-white">${positionData.value.toFixed(2)}</p>
            </div>
          </div>
          {/* Action hint based on phase */}
          <div className={`mt-3 pt-2 border-t ${currentPhase.borderColor} text-xs ${currentPhase.textColor}`}>
            {phase === 'HOLD' && '💎 Keep holding - breakout still fresh'}
            {phase === 'SCALE_OUT' && '⚖️ Consider taking some profits'}
            {phase === 'EXIT' && '🚨 High risk - consider closing position'}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-3 border-t border-cyber-500/10">
        <Link
          to={`/backtest/${signal.symbol}`}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg
                   bg-cyber-500/10 border border-cyber-500/30 text-cyber-400 text-sm font-medium
                   hover:bg-cyber-500/20 hover:border-cyber-500/50 transition-all"
        >
          <BarChart3 className="w-4 h-4" />
          Backtest
        </Link>
      </div>
    </motion.div>
  )
}
