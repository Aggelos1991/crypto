"""DeFiLlama API data fetcher (async) for TVL signals."""

from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

import httpx

from config.settings import settings
from src.caching.cache_manager import cache_manager
from src.models.market_data import DefiLlamaData

logger = logging.getLogger(__name__)


class DefiLlamaDataFetcher:
    BASE_URL = "https://api.llama.fi"

    def __init__(self) -> None:
        self._client: Optional[httpx.AsyncClient] = None
        self._sem = asyncio.Semaphore(5)

    async def _get_client(self) -> httpx.AsyncClient:
        if self._client is None:
            self._client = httpx.AsyncClient(timeout=httpx.Timeout(30.0))
        return self._client

    async def _get_json(self, endpoint: str) -> Any:
        async with self._sem:
            client = await self._get_client()
            r = await client.get(f"{self.BASE_URL}{endpoint}")
            r.raise_for_status()
            return r.json()

    async def get_protocol_tvl(self, protocol_name: str) -> Optional[DefiLlamaData]:
        """Get TVL data for a specific protocol."""
        try:
            # Check cache first
            cached_data = await cache_manager.get_cached_data(
                protocol_name, "defillama", settings.cache_ttl_seconds
            )
            if cached_data:
                return cached_data

            # Fetch protocol data
            endpoint = f"/protocol/{protocol_name}"
            data = await self._get_json(endpoint)

            if not data or 'tvl' not in data:
                return None

            # Extract TVL data
            tvl_data = data['tvl']
            if not isinstance(tvl_data, list) or len(tvl_data) == 0:
                return None

            # Get current TVL and changes
            current_tvl = float(tvl_data[-1].get("totalLiquidityUSD", 0.0))

            def _pct_change(days: int) -> float:
                cutoff = datetime.now() - timedelta(days=days)
                prev = None
                for p in reversed(tvl_data):
                    try:
                        ts = datetime.fromtimestamp(int(p["date"]))
                    except Exception:
                        continue
                    if ts <= cutoff:
                        prev = float(p.get("totalLiquidityUSD", 0.0))
                        break
                if prev and prev > 0:
                    return ((current_tvl - prev) / prev) * 100.0
                return 0.0

            changes_1d = _pct_change(1)
            changes_7d = _pct_change(7)
            changes_30d = _pct_change(30)

            inflows_24h = None
            outflows_24h = None

            defillama_data = DefiLlamaData(
                symbol=protocol_name,  # Using protocol name as symbol
                protocol_name=protocol_name,
                tvl=current_tvl,
                tvl_change_1d=changes_1d,
                tvl_change_7d=changes_7d,
                tvl_change_30d=changes_30d,
                inflows_24h=inflows_24h,
                outflows_24h=outflows_24h,
                timestamp=datetime.now()
            )

            # Cache the data
            await cache_manager.set_cached_data(
                protocol_name, "defillama", defillama_data, settings.cache_ttl_seconds
            )

            return defillama_data

        except Exception as e:
            logger.error(f"Error fetching TVL data for {protocol_name}: {e}")
            return None

    async def get_protocols_list(self) -> List[Dict]:
        """Get list of all protocols tracked by DeFiLlama."""
        try:
            cached = await cache_manager.get_cached_data("defillama_protocols", "defillama_protocols", 86400)
            if isinstance(cached, list):
                return cached
            data = await self._get_json("/protocols")
            if isinstance(data, list):
                await cache_manager.set_cached_data("defillama_protocols", "defillama_protocols", data, 86400)
                return data
            return []
        except Exception as e:
            logger.error(f"Error fetching protocols list: {e}")
            return []

    async def get_protocol_by_token_symbol(self, symbol: str) -> Optional[str]:
        """Find protocol name by token symbol."""
        try:
            # Check cache first
            cache_key = f"protocol_mapping_{symbol}"
            cached_mapping = await cache_manager.get_cached_data(symbol.upper(), "protocol_mapping", 86400)
            if cached_mapping:
                return cached_mapping

            # Get protocols list and search for symbol
            protocols = await self.get_protocols_list()

            for protocol in protocols:
                # DeFiLlama /protocols usually includes 'symbol' and 'name'
                if str(protocol.get("symbol", "")).upper() == symbol.upper():
                    protocol_name = str(protocol["name"])

                    # Cache the mapping
                    await cache_manager.set_cached_data(symbol.upper(), "protocol_mapping", protocol_name, 86400)

                    return protocol_name

            return None

        except Exception as e:
            logger.error(f"Error finding protocol for symbol {symbol}: {e}")
            return None

    async def get_tvl_chart(self, protocol_name: str, days: int = 30) -> Optional[List[Dict]]:
        """Get TVL chart data for a protocol."""
        try:
            endpoint = f"/protocol/{protocol_name}"
            data = await self._get_json(endpoint)

            if not data or 'tvl' not in data:
                return None

            tvl_data = data['tvl']
            if not isinstance(tvl_data, list):
                return None

            # Filter to last N days
            if days > 0:
                cutoff_date = datetime.now() - timedelta(days=days)
                tvl_data = [
                    point for point in tvl_data
                    if datetime.fromtimestamp(point['date']) >= cutoff_date
                ]

            return tvl_data

        except Exception as e:
            logger.error(f"Error fetching TVL chart for {protocol_name}: {e}")
            return None

    async def get_chains_tvl(self) -> Dict[str, float]:
        """Get TVL breakdown by blockchain."""
        try:
            data = await self._get_json("/chains")

            if not data:
                return {}

            chains_tvl = {}
            for chain in data:
                chains_tvl[chain['name']] = chain.get('tvl', 0)

            return chains_tvl

        except Exception as e:
            logger.error(f"Error fetching chains TVL: {e}")
            return {}

    async def get_global_tvl_stats(self) -> Optional[Dict]:
        """Get global DeFi TVL statistics."""
        try:
            data = await self._get_json("/tvls")
            return data if isinstance(data, dict) else None
        except Exception as e:
            logger.error(f"Error fetching global TVL stats: {e}")
            return None

    async def get_multiple_protocol_tvl(self, protocol_names: List[str]) -> Dict[str, DefiLlamaData]:
        """Fetch TVL data for multiple protocols concurrently."""
        tasks = [self.get_protocol_tvl(protocol) for protocol in protocol_names]
        results = await asyncio.gather(*tasks, return_exceptions=True)

        tvl_data = {}
        for protocol_name, result in zip(protocol_names, results):
            if isinstance(result, DefiLlamaData):
                tvl_data[protocol_name] = result

        return tvl_data

    async def get_protocol_yields(self, protocol_name: str) -> Optional[List[Dict]]:
        """Get yield farming data for a protocol."""
        try:
            data = await self._get_json(f"/protocol/{protocol_name}")
            return data.get('yields', [])
        except Exception as e:
            logger.error(f"Error fetching yields for {protocol_name}: {e}")
            return None


# Global instance
defillama_fetcher = DefiLlamaDataFetcher()