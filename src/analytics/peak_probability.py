def peak_probability(days_since_breakout: int, time_to_peak: dict) -> str:
    """
    Returns probability of being near peak based on historical distribution.
    Output: LOW / MEDIUM / HIGH
    """

    if not time_to_peak:
        return "UNKNOWN"

    p60 = time_to_peak.get("p60_days")
    p75 = time_to_peak.get("p75_days")

    if p60 is None or p75 is None:
        return "UNKNOWN"

    if days_since_breakout < p60:
        return "LOW"

    if p60 <= days_since_breakout < p75:
        return "MEDIUM"

    return "HIGH"