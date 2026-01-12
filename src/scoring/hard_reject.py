def hard_reject(market: dict) -> bool:
    symbol = (market.get("symbol") or "").lower()
    name = (market.get("name") or "").lower()

    # ❌ 1. GOLD / COMMODITY-BACKED (NEVER explode)
    gold_keywords = [
        "gold", "paxg", "xaut", "tether gold",
        "commodity", "silver", "platinum"
    ]
    if any(k in symbol for k in gold_keywords):
        return True
    if any(k in name for k in gold_keywords):
        return True

    # ❌ 2. STABLES & PEGGED
    stable_keywords = [
        "usd", "usdt", "usdc", "dai", "tusd",
        "busd", "frax", "eur", "gbp", "stable",
        "cash"
    ]
    if any(k in symbol for k in stable_keywords):
        return True
    if any(k in name for k in stable_keywords):
        return True

    # ❌ 3. WRAPPED / BRIDGED / SYNTHETIC
    wrapped_keywords = [
        "weth", "wbtc", "wbnb", "btc.b", "btcb",
        "wrapped", "bridged", "peg", "synthetic",
        "staked", "liquid staking"
    ]
    if any(k in symbol for k in wrapped_keywords):
        return True
    if any(k in name for k in wrapped_keywords):
        return True

    # ❌ 4. BTC / ETH PROXIES
    if symbol in {"btc", "eth", "bnb"}:
        return True

    # ❌ 5. TOO BIG = NO EXPLOSION
    market_cap = market.get("market_cap")
    if market_cap and market_cap > 5_000_000_000:
        return True

    # ❌ 6. DEAD / INVALID
    if market_cap is None or market_cap <= 0:
        return True

    return False