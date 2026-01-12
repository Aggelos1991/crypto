import aiohttp

BASE_URL = "https://api.binance.com"


async def get_klines(symbol: str, interval="15m", limit=96):
    timeout = aiohttp.ClientTimeout(total=5)
    async with aiohttp.ClientSession(timeout=timeout) as session:
        async with session.get(
            f"{BASE_URL}/api/v3/klines",
            params={
                "symbol": symbol,
                "interval": interval,
                "limit": limit,
            },
        ) as resp:
            return await resp.json()