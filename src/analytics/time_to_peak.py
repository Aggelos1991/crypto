from statistics import median
from typing import List, Dict


def compute_time_to_peak(peak_days: List[int]) -> Dict[str, int]:
    """
    Given historical days-to-peak after breakout,
    returns probabilistic time bands.
    """

    if not peak_days:
        return {}

    peak_days_sorted = sorted(peak_days)

    def percentile(p: float):
        idx = int(len(peak_days_sorted) * p)
        return peak_days_sorted[min(idx, len(peak_days_sorted) - 1)]

    return {
        "median_days": int(median(peak_days_sorted)),
        "p60_days": percentile(0.60),
        "p75_days": percentile(0.75),
        "p85_days": percentile(0.85),
    }


def sell_window_from_time_to_peak(t: Dict[str, int]) -> str:
    """
    Human-readable optimal sell window.
    """
    if not t:
        return "N/A"

    return f"Day {t['p60_days']}–{t['p75_days']}"