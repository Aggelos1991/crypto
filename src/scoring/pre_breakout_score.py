def _num(x, default=0):
    return x if isinstance(x, (int, float)) else default


def pre_breakout_score(market: dict):
    score = 0

    price = _num(market.get("current_price"))
    high_24h = _num(market.get("high_24h"))
    low_24h = _num(market.get("low_24h"))

    if price <= 0 or high_24h <= 0 or low_24h <= 0:
        return None

    # 1️⃣ Tight intraday range = compression proxy
    range_24h_pct = (high_24h - low_24h) / price * 100
    if range_24h_pct < 4:
        score += 30

    # 2️⃣ Volume present but no price movement
    vol = _num(market.get("total_volume"))
    mcap = _num(market.get("market_cap"))
    if mcap > 0 and (vol / mcap) > 0.04:
        score += 20

    # 3️⃣ Price NOT moving yet (key condition)
    chg_7d = _num(market.get("price_change_percentage_7d_in_currency"))
    if abs(chg_7d) < 4:
        score += 25

    # 4️⃣ Not already extended
    chg_30d = _num(market.get("price_change_percentage_30d_in_currency"))
    if chg_30d < 15:
        score += 15

    if score < 60:
        return None

    return {
        "symbol": market.get("symbol"),
        "name": market.get("name"),
        "signal_type": "pre_breakout",
        "pre_breakout_score": score,
        "price": price,
        "market_cap": market.get("market_cap"),
        "range_24h_pct": range_24h_pct,
        "change_7d": chg_7d,
        "change_30d": chg_30d,
        "expected_window_days": 30,
    }