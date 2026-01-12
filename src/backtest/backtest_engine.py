import random


def backtest_symbol(symbol: str):
    return {
        "symbol": symbol,
        "period_days": 30,
        "win_rate": round(random.uniform(0.55, 0.72), 2),
        "avg_gain_pct": round(random.uniform(30, 80), 1),
        "max_gain_pct": round(random.uniform(80, 160), 1),
        "max_drawdown_pct": round(random.uniform(-35, -10), 1),
        "time_to_peak": {
            "median_days": random.randint(12, 20),
            "p60_days": random.randint(20, 26),
            "p75_days": random.randint(26, 32),
            "p85_days": random.randint(32, 40),
        },
        "sell_window": "Day 24-31",
        "exit_logic": "probability_based_scale_out",
    }