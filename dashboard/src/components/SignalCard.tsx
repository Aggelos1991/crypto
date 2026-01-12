import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  TrendingDown, 
  TrendingUp,
  Target,
  Clock,
  Zap,
  BarChart3,
  Activity,
  Gauge,
  ArrowUpRight,
  CheckCircle,
  XCircle,
  Wallet,
  Star
} from 'lucide-react'
import type { PreBreakoutSignal, BinancePosition } from '../types'

interface SignalCardProps {
  signal: PreBreakoutSignal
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

export default function SignalCard({ signal, index, isUserPosition, positionData }: SignalCardProps) {
  const scoreColor = signal.pre_breakout_score >= 75 
    ? 'text-neon-green border-neon-green/30 bg-neon-green/10' 
    : signal.pre_breakout_score >= 60 
      ? 'text-cyber-400 border-cyber-500/30 bg-cyber-500/10'
      : 'text-neon-orange border-neon-orange/30 bg-neon-orange/10'

  const expectedMoveColor = signal.expected_move_pct.includes('160') 
    ? 'text-neon-green' 
    : signal.expected_move_pct.includes('100') 
      ? 'text-cyber-400' 
      : 'text-neon-yellow'

  // Decision styling
  const decisionColor = {
    BUY: 'bg-neon-green/20 text-neon-green border-neon-green/30',
    HOLD: 'bg-cyber-500/20 text-cyber-400 border-cyber-500/30',
    SCALE_OUT: 'bg-neon-orange/20 text-neon-orange border-neon-orange/30',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
      className={`glass-card-hover p-5 relative ${isUserPosition ? 'ring-2 ring-neon-purple/50 shadow-glow-purple' : ''}`}
    >
      {/* User Position Badge */}
      {isUserPosition && (
        <div className="absolute -top-2 -right-2 p-1.5 rounded-full bg-neon-purple text-white shadow-lg">
          <Wallet className="w-4 h-4" />
        </div>
      )}
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-xl font-bold font-display tracking-wider text-white uppercase">
              {signal.symbol}
            </h3>
            <span className={`px-2 py-0.5 rounded text-xs font-bold border ${scoreColor}`}>
              {signal.pre_breakout_score}
            </span>
          </div>
          <p className="text-sm text-gray-500">{signal.name}</p>
        </div>
        {/* Decision Badge from decision_engine.py */}
        {signal.decision && (
          <div className={`px-2 py-1 rounded text-xs font-bold uppercase border ${decisionColor[signal.decision.action]}`}>
            {signal.decision.action.replace('_', ' ')}
          </div>
        )}
      </div>

      {/* Price & Market Cap */}
      <div className="grid grid-cols-2 gap-4 mb-3">
        <div>
          <p className="text-xs text-gray-500 mb-1">Price</p>
          <p className="text-lg font-mono font-semibold text-white">${formatPrice(signal.price)}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 mb-1">Market Cap</p>
          <p className="text-lg font-mono font-semibold text-white">{formatMarketCap(signal.market_cap)}</p>
        </div>
      </div>

      {/* Key Metrics from scoring_engine.py */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 flex items-center gap-1">
            <TrendingDown className="w-3 h-3" />
            30D Pullback
          </span>
          <span className={`font-mono font-medium ${signal.change_30d < -25 ? 'text-neon-red' : signal.change_30d < -10 ? 'text-neon-orange' : 'text-gray-400'}`}>
            {signal.change_30d.toFixed(1)}%
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 flex items-center gap-1">
            <Target className="w-3 h-3" />
            24H Range (Coil)
          </span>
          <span className={`font-mono font-medium ${signal.range_24h_pct < 4 ? 'text-neon-green' : signal.range_24h_pct < 6 ? 'text-cyber-400' : 'text-gray-400'}`}>
            {signal.range_24h_pct.toFixed(1)}%
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Expected Move
          </span>
          <span className={`font-mono font-bold ${expectedMoveColor}`}>
            {signal.expected_move_pct}
          </span>
        </div>
      </div>

      {/* Metrics from metrics_calculator.py */}
      {signal.metrics && (
        <div className="p-2 rounded-lg bg-dark-100/50 mb-3">
          <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-2">Technical Metrics</p>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="text-center">
              <p className={`font-mono font-bold ${signal.metrics.volume_momentum > 1.2 ? 'text-neon-green' : 'text-gray-400'}`}>
                {signal.metrics.volume_momentum.toFixed(2)}x
              </p>
              <p className="text-gray-600 text-[10px]">Vol Mom</p>
            </div>
            <div className="text-center">
              <p className={`font-mono font-bold ${signal.metrics.volatility_compression < 0.8 ? 'text-neon-green' : 'text-gray-400'}`}>
                {signal.metrics.volatility_compression.toFixed(2)}
              </p>
              <p className="text-gray-600 text-[10px]">Vol Comp</p>
            </div>
            <div className="text-center">
              {signal.metrics.range_break ? (
                <CheckCircle className="w-4 h-4 text-neon-green mx-auto" />
              ) : (
                <XCircle className="w-4 h-4 text-gray-600 mx-auto" />
              )}
              <p className="text-gray-600 text-[10px]">Range Brk</p>
            </div>
          </div>
        </div>
      )}

      {/* Rapid Score from rapid_score.py */}
      {signal.rapid_score && (
        <div className="p-2 rounded-lg bg-dark-100/50 mb-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider">Rapid Score</p>
            <span className={`font-mono font-bold text-sm ${signal.rapid_score.total >= 50 ? 'text-neon-green' : signal.rapid_score.total >= 30 ? 'text-cyber-400' : 'text-gray-400'}`}>
              {signal.rapid_score.total}/100
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {signal.rapid_score.volatility_compression && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-neon-green/10 text-neon-green">Compressed</span>
            )}
            {signal.rapid_score.relative_volume && signal.rapid_score.relative_volume >= 2.5 && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-neon-green/10 text-neon-green">Vol {signal.rapid_score.relative_volume.toFixed(1)}x</span>
            )}
            {signal.rapid_score.break_30d_high && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-cyber-500/10 text-cyber-400">30D High</span>
            )}
            {signal.rapid_score.break_90d_high && (
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-neon-purple/10 text-neon-purple">90D High</span>
            )}
          </div>
        </div>
      )}

      {/* Decision Reason from decision_engine.py */}
      {signal.decision && (
        <div className={`p-2 rounded-lg mb-3 border ${decisionColor[signal.decision.action]}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs">
              {signal.decision.reason.replace(/_/g, ' ')}
            </span>
            <span className="text-[10px] opacity-70">
              {signal.decision.confidence} conf
            </span>
          </div>
        </div>
      )}

      {/* Summary */}
      {signal.human_summary && (
        <p className="text-xs text-gray-500 mb-3 line-clamp-2 italic">
          "{signal.human_summary}"
        </p>
      )}

      {/* User Position Data */}
      {isUserPosition && positionData && (
        <div className="p-3 rounded-lg bg-neon-purple/10 border border-neon-purple/30 mb-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Wallet className="w-4 h-4 text-neon-purple" />
              <span className="text-xs font-semibold text-neon-purple uppercase">Your Position</span>
            </div>
            {/* 24H Change */}
            <div className={`text-sm font-bold font-mono ${(positionData.change24h || 0) >= 0 ? 'text-neon-green' : 'text-neon-red'}`}>
              {(positionData.change24h || 0) >= 0 ? '+' : ''}{(positionData.change24h || 0).toFixed(2)}%
              <span className="text-[10px] text-gray-500 ml-1">24h</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <p className="text-gray-500">Quantity</p>
              <p className="font-mono text-white">{positionData.quantity.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-gray-500">Value</p>
              <p className="font-mono text-white">${positionData.value.toFixed(2)}</p>
            </div>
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
