def rapid_score(m):
    score = 0

    # 🔥 Compression → Expansion (squeeze release)
    if m.volatility_compression and m.volatility_expansion:
        score += 20

    # 🔥 Relative volume (απαραίτητο)
    if m.relative_volume is not None:
        if m.relative_volume >= 3:
            score += 20
        elif m.relative_volume >= 2.5:
            score += 15

    # 🔥 Breakouts που μετράνε
    if m.break_30d_high:
        score += 15

    if m.break_90d_high:
        score += 25

    # 🔥 Trend ήδη θετικό
    if m.trend_strength is not None and m.trend_strength > 0.7:
        score += 10

    return min(score, 100)