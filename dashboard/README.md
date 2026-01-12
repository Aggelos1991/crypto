# Crypto Breakout Scanner Dashboard

A dark futuristic dashboard for the **Pre-Breakout Scanner** and **Backtesting** system.

## Features

### 🔍 Pre-Breakout Scanner
- Real-time signal detection based on price compression
- Score-based ranking (50-100 scale)
- Key metrics: 30D pullback, 24H range (coil), expected move
- Grid and table view modes
- Filtering by minimum score

### 📊 Backtest Module
- Historical performance analysis per symbol
- Win rate, avg/max gains, max drawdown metrics
- Time-to-peak distribution chart
- Peak probability curve visualization
- Optimal sell window recommendations

## Data Format

The dashboard displays data matching your Python backend output:

**Scanner Output:**
```json
{
  "symbol": "PEPE",
  "name": "Pepe",
  "signal_type": "pre_breakout",
  "pre_breakout_score": 80,
  "price": 0.00001234,
  "market_cap": 4200000000,
  "range_24h_pct": 4.2,
  "change_7d": -8.5,
  "change_30d": -32.4,
  "expected_window_days": 30,
  "expected_move_pct": "25-160%",
  "peak_probability": "LOW",
  "action": "BUY",
  "human_summary": "..."
}
```

**Backtest Output:**
```json
{
  "symbol": "PEPE",
  "period_days": 30,
  "win_rate": 0.65,
  "avg_gain_pct": 52.3,
  "max_gain_pct": 120.5,
  "max_drawdown_pct": -22.4,
  "time_to_peak": {
    "median_days": 16,
    "p60_days": 22,
    "p75_days": 28,
    "p85_days": 35
  },
  "sell_window": "Day 24-31",
  "exit_logic": "probability_based_scale_out"
}
```

## Getting Started

```bash
# Navigate to dashboard
cd dashboard

# Install dependencies
bun install

# Start dev server
bun dev
```

Dashboard runs at **http://localhost:3000**

## CLI Commands

The dashboard mirrors your command-line tools:

```bash
# Run scanner
python main.py scan --top 20

# Run backtest
python main.py backtest --symbol PEPE
```

## Tech Stack

- React 18 + TypeScript
- Vite
- TailwindCSS (dark futuristic theme)
- Framer Motion (animations)
- Recharts (charts)

## Project Structure

```
dashboard/
├── src/
│   ├── components/
│   │   ├── Layout.tsx        # Main layout with nav
│   │   ├── SignalCard.tsx    # Pre-breakout signal card
│   │   └── SignalTable.tsx   # Signals table view
│   ├── pages/
│   │   ├── Scanner.tsx       # Pre-breakout scanner page
│   │   └── Backtest.tsx      # Backtest analysis page
│   ├── hooks/
│   │   └── useApi.ts         # Data fetching hooks
│   ├── services/
│   │   └── api.ts            # API + mock data
│   └── types/
│       └── index.ts          # TypeScript types
└── ...
```
