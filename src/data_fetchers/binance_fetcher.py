import httpx
import asyncio
import logging

logger = logging.getLogger(__name__)


class BinanceDataFetcher:
    BASE_URL = "https://api.binance.com/api/v3"

    def __init__(self):
        self._cache = None
        self._last = 0

    async def get_all_24hr_tickers(self):
        now = asyncio.get_event_loop().time()

        # cache 60s
        if self._cache and now - self._last < 60:
            return self._cache

        async with httpx.AsyncClient(timeout=10) as client:
            r = await client.get(f"{self.BASE_URL}/ticker/24hr")
            r.raise_for_status()
            data = r.json()

        self._cache = data
        self._last = now
        return data


binance_fetcher = BinanceDataFetcher()