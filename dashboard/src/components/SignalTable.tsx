import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { BarChart3, ChevronUp, ChevronDown, Wallet } from 'lucide-react'
import type { PreBreakoutSignal, SortField, SortOrder } from '../types'

interface SignalTableProps {
  signals: PreBreakoutSignal[]
  sortField: SortField
  sortOrder: SortOrder
  onSort: (field: SortField) => void
  userSymbols?: Set<string>
}

function formatPrice(price: number): string {
  if (price < 0.0001) return price.toExponential(4)
  if (price < 1) return price.toFixed(6)
  return price.toLocaleString(undefined, { maximumFractionDigits: 4 })
}

function formatMarketCap(cap: number): string {
  if (cap >= 1e9) return `$${(cap / 1e9).toFixed(2)}B`
  if (cap >= 1e6) return `$${(cap / 1e6).toFixed(0)}M`
  return `$${cap.toLocaleString()}`
}

export default function SignalTable({ signals, sortField, sortOrder, onSort, userSymbols }: SignalTableProps) {
  // Check if signal matches user position
  const isUserPosition = (symbol: string) => {
    if (!userSymbols) return false
    const asset = symbol.replace('USDT', '').replace('BUSD', '').toUpperCase()
    return userSymbols.has(asset)
  }
  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <span className="w-4" />
    return sortOrder === 'asc' 
      ? <ChevronUp className="w-4 h-4 text-cyber-400" /> 
      : <ChevronDown className="w-4 h-4 text-cyber-400" />
  }

  const columns: { key: SortField; label: string; align?: 'left' | 'right' }[] = [
    { key: 'pre_breakout_score', label: 'Score' },
    { key: 'price', label: 'Price', align: 'right' },
    { key: 'market_cap', label: 'MCap', align: 'right' },
    { key: 'change_30d', label: '30D Chg', align: 'right' },
    { key: 'expected_move_pct', label: 'Exp. Move', align: 'right' },
  ]

  // Decision colors
  const decisionColor = {
    BUY: 'bg-neon-green/20 text-neon-green',
    HOLD: 'bg-cyber-500/20 text-cyber-400',
    SCALE_OUT: 'bg-neon-orange/20 text-neon-orange',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card overflow-hidden"
    >
      <div className="overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr className="bg-dark-100/50">
              <th className="w-12">#</th>
              <th>Symbol</th>
              {columns.map(({ key, label, align }) => (
                <th 
                  key={key}
                  onClick={() => onSort(key)}
                  className={`cursor-pointer hover:text-cyber-400 transition-colors ${align === 'right' ? 'text-right' : ''}`}
                >
                  <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
                    {label}
                    <SortIcon field={key} />
                  </div>
                </th>
              ))}
              <th>Range</th>
              <th>Vol Mom</th>
              <th>Decision</th>
              <th className="w-20"></th>
            </tr>
          </thead>
          <tbody>
            {signals.map((signal, index) => {
              const scoreColor = signal.pre_breakout_score >= 75 
                ? 'text-neon-green' 
                : signal.pre_breakout_score >= 60 
                  ? 'text-cyber-400'
                  : 'text-neon-orange'

              const hasPosition = isUserPosition(signal.symbol)

              return (
                <motion.tr
                  key={signal.symbol}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03 }}
                  className={`group ${hasPosition ? 'bg-neon-purple/5' : ''}`}
                >
                  <td className="text-gray-500 font-mono text-sm">{index + 1}</td>
                  <td>
                    <div className="flex items-center gap-2">
                      {hasPosition && (
                        <span className="p-1 rounded-full bg-neon-purple text-white">
                          <Wallet className="w-3 h-3" />
                        </span>
                      )}
                      <div>
                        <span className={`font-bold font-display tracking-wide uppercase ${hasPosition ? 'text-neon-purple' : 'text-white'}`}>
                          {signal.symbol}
                        </span>
                        <p className="text-xs text-gray-500">{signal.name}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`font-bold font-mono text-lg ${scoreColor}`}>
                      {signal.pre_breakout_score}
                    </span>
                  </td>
                  <td className="text-right font-mono text-gray-300">
                    ${formatPrice(signal.price)}
                  </td>
                  <td className="text-right font-mono text-gray-300">
                    {formatMarketCap(signal.market_cap)}
                  </td>
                  <td className={`text-right font-mono font-medium
                    ${signal.change_30d < -25 ? 'text-neon-red' : signal.change_30d < -10 ? 'text-neon-orange' : 'text-gray-400'}`}>
                    {signal.change_30d.toFixed(1)}%
                  </td>
                  <td className={`text-right font-mono font-bold
                    ${signal.expected_move_pct.includes('160') ? 'text-neon-green' : 
                      signal.expected_move_pct.includes('100') ? 'text-cyber-400' : 'text-neon-yellow'}`}>
                    {signal.expected_move_pct}
                  </td>
                  <td className={`font-mono text-sm ${signal.range_24h_pct < 4 ? 'text-neon-green' : signal.range_24h_pct < 6 ? 'text-cyber-400' : 'text-gray-500'}`}>
                    {signal.range_24h_pct.toFixed(1)}%
                  </td>
                  <td className="font-mono text-sm">
                    {signal.metrics ? (
                      <span className={signal.metrics.volume_momentum > 1.2 ? 'text-neon-green' : 'text-gray-500'}>
                        {signal.metrics.volume_momentum.toFixed(2)}x
                      </span>
                    ) : '—'}
                  </td>
                  <td>
                    {signal.decision ? (
                      <span className={`px-2 py-1 rounded text-xs font-bold uppercase ${decisionColor[signal.decision.action]}`}>
                        {signal.decision.action.replace('_', ' ')}
                      </span>
                    ) : (
                      <span className="px-2 py-1 rounded text-xs font-bold uppercase bg-neon-green/20 text-neon-green">
                        {signal.action}
                      </span>
                    )}
                  </td>
                  <td>
                    <Link
                      to={`/backtest/${signal.symbol}`}
                      className="flex items-center justify-center w-8 h-8 rounded-lg
                               bg-cyber-500/10 text-cyber-400 hover:bg-cyber-500/20
                               transition-colors"
                      title="Run Backtest"
                    >
                      <BarChart3 className="w-4 h-4" />
                    </Link>
                  </td>
                </motion.tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </motion.div>
  )
}
