def _num(x, default=0):
    return x if isinstance(x, (int, float)) else default


def breakout_trigger(market: dict):
    """
    Confirms that a PRE-BREAKOUT coin has STARTED breaking out.
    Conditions:
    - price breaks above recent high
    - volume expansion
    """

    price = _num(market.get("current_price"))
    high_24h = _num(market.get("high_24h"))
    low_24h = _num(market.get("low_24h"))

    volume = _num(market.get("total_volume"))
    market_cap = _num(market.get("market_cap"))

    if price <= 0 or high_24h <= 0:
        return None

    # 1️⃣ Price breaks above range
    if price <= high_24h * 1.01:
        return None

    # 2️⃣ Volume expansion confirmation
    if market_cap <= 0 or (volume / market_cap) < 0.08:
        return None

    return {
        "symbol": market.get("symbol"),
        "name": market.get("name"),
        "signal_type": "breakout",
        "trigger": "range_high + volume",
        "entry_zone": f"{price * 0.995:.4f} – {price * 1.01:.4f}",
        "price": price,
        "market_cap": market_cap,
        "confidence": "high",
    }