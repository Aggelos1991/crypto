from datetime import datetime, timezone


def days_since_breakout(breakout_date: str) -> int:
    """
    Calculates days since breakout.
    breakout_date format: YYYY-MM-DD
    """

    breakout_dt = datetime.strptime(breakout_date, "%Y-%m-%d")
    breakout_dt = breakout_dt.replace(tzinfo=timezone.utc)

    now = datetime.now(timezone.utc)
    return max((now - breakout_dt).days, 0)