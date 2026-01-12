def decide_action(market: dict) -> dict:
    score = market.get("pre_breakout_score", 0)
    peak_prob = market.get("peak_probability", "LOW")
    days = market.get("days_since_breakout", 0)

    time_to_peak = market.get("time_to_peak", {})
    median = time_to_peak.get("median_days", 15)
    p75 = time_to_peak.get("p75_days", 25)

    # --- DECISION LOGIC ---

    if score >= 75 and peak_prob == "LOW" and days <= median:
        action = "BUY"
        confidence = "HIGH"
        reason = "early_pre_breakout_low_peak_risk"

    elif days <= p75 and peak_prob in ("LOW", "MEDIUM"):
        action = "HOLD"
        confidence = "MEDIUM"
        reason = "mid_cycle_trend_intact"

    else:
        action = "SCALE_OUT"
        confidence = "HIGH"
        reason = "late_cycle_peak_risk"

    return {
        "symbol": market.get("symbol"),
        "action": action,
        "confidence": confidence,
        "reason": reason
    }