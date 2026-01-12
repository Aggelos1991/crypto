def generate_human_summary(data: dict) -> str:
    pullback = data.get("change_30d", 0)
    move = data.get("expected_move_pct", "N/A")
    action = data.get("action", "HOLD")
    peak = data.get("peak_probability", "UNKNOWN")

    if pullback <= -25:
        pullback_desc = "strong recent correction"
    elif pullback <= -10:
        pullback_desc = "moderate pullback"
    else:
        pullback_desc = "stable price structure"

    return (
        f"Early-stage setup with {pullback_desc}, "
        f"peak risk {peak.lower()}. "
        f"Statistical models suggest a potential {move} move, "
        f"current bias: {action}."
    )