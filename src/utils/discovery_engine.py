from src.scoring.scoring_engine import score_market
from src.utils.human_summary import generate_human_summary


class DiscoveryEngine:
    def __init__(self, markets):
        self.markets = markets

    async def discover_scan(self, top_n: int):
        results = []

        for market in self.markets:
            scored = score_market(market)
            if not scored:
                continue

            scored["human_summary"] = generate_human_summary(scored)
            results.append(scored)

        results.sort(
            key=lambda x: x.get("pre_breakout_score", 0),
            reverse=True,
        )

        return results[:top_n]