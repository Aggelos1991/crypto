import { ReactNode, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Scan, 
  BarChart3, 
  Menu, 
  X,
  Zap,
  Activity,
  Terminal,
  Wallet
} from 'lucide-react'

interface LayoutProps {
  children: ReactNode
}

const navItems = [
  { path: '/', label: 'Scanner', icon: Scan },
  { path: '/backtest', label: 'Backtest', icon: BarChart3 },
  { path: '/portfolio', label: 'Portfolio', icon: Wallet },
]

export default function Layout({ children }: LayoutProps) {
  const location = useLocation()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-cyber-500/20 bg-dark-500/80 backdrop-blur-xl">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-3 group">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyber-500 to-neon-purple flex items-center justify-center
                              shadow-glow-cyan transition-all duration-300 group-hover:shadow-glow-purple">
                  <Zap className="w-6 h-6 text-dark-500" />
                </div>
              </div>
              <div>
                <h1 className="font-display font-bold text-lg tracking-wider text-white">
                  BREAKOUT<span className="text-cyber-400">SCANNER</span>
                </h1>
                <p className="text-xs text-gray-500 -mt-0.5">Pre-Breakout Detection System</p>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path || 
                  (item.path === '/backtest' && location.pathname.startsWith('/backtest'))
                const Icon = item.icon
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`relative px-4 py-2 rounded-lg flex items-center gap-2 transition-all duration-300
                              ${isActive 
                                ? 'text-cyber-400' 
                                : 'text-gray-400 hover:text-white hover:bg-cyber-500/10'
                              }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="font-medium text-sm">{item.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="navbar-indicator"
                        className="absolute inset-0 rounded-lg border border-cyber-500/50 bg-cyber-500/10"
                        style={{ zIndex: -1 }}
                        transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                  </Link>
                )
              })}
            </nav>

            {/* CLI hint */}
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-dark-100/50 border border-cyber-500/20">
              <Terminal className="w-4 h-4 text-gray-500" />
              <code className="text-xs text-gray-400">python main.py scan --top 20</code>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-cyber-500/10 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-cyber-500/20 bg-dark-500/95 backdrop-blur-xl"
            >
              <nav className="px-4 py-4 space-y-1">
                {navItems.map((item) => {
                  const isActive = location.pathname === item.path
                  const Icon = item.icon
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
                                ${isActive 
                                  ? 'bg-cyber-500/20 text-cyber-400' 
                                  : 'text-gray-400 hover:bg-cyber-500/10 hover:text-white'
                                }`}
                    >
                      <Icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  )
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-cyber-500/10 py-4 mt-auto">
        <div className="max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <Activity className="w-3 h-3" />
              <span>Crypto Breakout Scanner • Pre-breakout detection via price compression analysis</span>
            </div>
            <code className="text-gray-500">v1.0.0</code>
          </div>
        </div>
      </footer>
    </div>
  )
}
