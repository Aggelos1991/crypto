def is_breakout(market: dict) -> bool:
    """
    Daily breakout confirmation using CoinGecko data.
    Designed for swing / multi-day systems.
    """

    price = market.get("current_price")
    high_7d = market.get("high_7d")
    change_24h = market.get("price_change_percentage_24h")
    low_24h = market.get("low_24h")
    high_24h = market.get("high_24h")

    if not all([price, high_7d, change_24h, low_24h, high_24h]):
        return False

    # Rule 1: Price breaks recent range
    if price <= high_7d:
        return False

    # Rule 2: Momentum confirmation
    if change_24h < 3.0:
        return False

    # Rule 3: Range expansion (volatility expansion)
    range_pct = ((high_24h - low_24h) / price) * 100
    if range_pct < 3.0:
        return False

    return True