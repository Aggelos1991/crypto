def score_market(market: dict):
    """
    Scores a market for pre-breakout conditions.
    Returns None if required data is missing.
    """

    try:
        price = market.get("current_price")
        high_24h = market.get("high_24h")
        low_24h = market.get("low_24h")

        # 🚨 HARD DATA VALIDATION (THIS FIXES YOUR CRASH)
        if price is None or high_24h is None or low_24h is None:
            return None

        if price <= 0 or high_24h <= 0 or low_24h <= 0:
            return None

        range_24h_pct = ((high_24h - low_24h) / price) * 100

        change_7d = market.get("price_change_percentage_7d_in_currency") or 0
        change_30d = market.get("price_change_percentage_30d_in_currency") or 0
        market_cap = market.get("market_cap") or 0

        score = 0

        # 📉 Strong pullback (compression before move)
        if change_30d < -25:
            score += 40
        elif change_30d < -10:
            score += 25

        # 🧘 Low recent volatility (coil)
        if range_24h_pct < 6:
            score += 25

        # 💧 Liquidity filter
        if market_cap > 5_000_000:
            score += 15

        if score < 50:
            return None

        expected_move = "25-50%"
        if score >= 80:
            expected_move = "25-160%"
        elif score >= 65:
            expected_move = "25-100%"

        return {
            "symbol": market.get("symbol"),
            "name": market.get("name"),
            "signal_type": "pre_breakout",
            "pre_breakout_score": score,
            "price": price,
            "market_cap": market_cap,
            "range_24h_pct": round(range_24h_pct, 2),
            "change_7d": round(change_7d, 2),
            "change_30d": round(change_30d, 2),
            "expected_window_days": 30,
            "expected_move_pct": expected_move,
            "days_since_breakout": 0,
            "peak_probability": "LOW",
            "action": "BUY",
        }

    except Exception:
        # Absolute safety net — NEVER crash scan
        return None