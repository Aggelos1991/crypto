def estimate_expected_move(market: dict, signal_type: str):
    market_cap = market.get("market_cap") or 0
    change_30d = market.get("price_change_percentage_30d_in_currency") or 0
    range_24h = 0

    high_24h = market.get("high_24h")
    low_24h = market.get("low_24h")

    if high_24h and low_24h and high_24h > 0:
        range_24h = (high_24h - low_24h) / high_24h * 100

    # Base expected move by signal
    if signal_type == "breakout":
        base_low, base_high = 40, 120
    else:  # pre_breakout
        base_low, base_high = 25, 80

    # Small caps move more
    if market_cap < 50_000_000:
        base_high += 40
    elif market_cap > 1_000_000_000:
        base_high -= 30

    # Large prior drawdown increases rebound potential
    if change_30d < -30:
        base_high += 20

    # Very tight range → energy stored
    if range_24h < 3:
        base_high += 20

    # Clamp sanity
    base_low = max(base_low, 15)
    base_high = min(base_high, 250)

    return f"{base_low}-{base_high}%"