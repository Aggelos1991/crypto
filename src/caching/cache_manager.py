"""Caching layer (Redis preferred, in-memory fallback)."""

from __future__ import annotations

import json
import logging
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple, Type, Union, cast

from pydantic import BaseModel

from config.settings import settings
from src.models.market_data import (
    CoinGeckoData,
    DefiLlamaData,
    FuturesData,
    HistoricalData,
    OrderBookDepth,
    PriceData,
)

logger = logging.getLogger(__name__)

try:
    import redis  # type: ignore

    _REDIS_IMPORT_OK = True
except Exception:
    redis = None  # type: ignore
    _REDIS_IMPORT_OK = False


Cacheable = Union[
    PriceData,
    OrderBookDepth,
    FuturesData,
    CoinGeckoData,
    DefiLlamaData,
    HistoricalData,
    Dict[str, Any],
    List[Any],
    str,
    float,
    int,
    bool,
    None,
]


class CacheManager:
    """Cache manager with Redis backend and in-memory fallback."""

    def __init__(self) -> None:
        self._memory: Dict[str, Tuple[datetime, Optional[int], str]] = {}
        self._use_redis = False
        self._cache_dir = Path(__file__).resolve().parents[2] / ".cache"
        self._cache_dir.mkdir(parents=True, exist_ok=True)

        if not _REDIS_IMPORT_OK:
            logger.warning("Redis client not available; using in-memory cache")
            return

        try:
            self.redis_client = redis.Redis(  # type: ignore[attr-defined]
                host=settings.redis_host,
                port=settings.redis_port,
                db=settings.redis_db,
                password=settings.redis_password,
                decode_responses=True,
                socket_timeout=5,
                socket_connect_timeout=5,
            )
            self.redis_json = redis.Redis(  # type: ignore[attr-defined]
                host=settings.redis_host,
                port=settings.redis_port,
                db=settings.redis_db,
                password=settings.redis_password,
                decode_responses=False,
                socket_timeout=5,
                socket_connect_timeout=5,
            )
            self.redis_client.ping()
            self._use_redis = True
        except Exception as e:
            logger.warning(f"Redis not reachable; using in-memory cache ({e})")
            self._use_redis = False

    def _make_key(self, prefix: str, symbol: str, data_type: str) -> str:
        """Create standardized cache key."""
        return f"{prefix}:{symbol}:{data_type}"

    def _file_path_for_key(self, key: str) -> Path:
        safe = key.replace("/", "_").replace(":", "__")
        return self._cache_dir / f"{safe}.json"

    def _serialize_data(self, data: Cacheable) -> str:
        """Serialize data for Redis storage."""
        if isinstance(data, BaseModel):
            # pydantic v2
            return data.model_dump_json()
        return json.dumps(data, default=str)

    def _deserialize_data(self, data_str: str, data_type: Type[Any]) -> Cacheable:
        """Deserialize data from Redis storage."""
        data_dict = json.loads(data_str)

        # Convert datetime strings back to datetime objects
        if isinstance(data_dict, dict):
            if "timestamp" in data_dict and isinstance(data_dict["timestamp"], str):
                data_dict["timestamp"] = datetime.fromisoformat(data_dict["timestamp"])
            if "last_updated" in data_dict and isinstance(data_dict["last_updated"], str):
                data_dict["last_updated"] = datetime.fromisoformat(data_dict["last_updated"])

        # Handle nested timestamps in lists
        if isinstance(data_dict, dict):
            for key, value in data_dict.items():
                if isinstance(value, list) and key == "timestamps":
                    data_dict[key] = [
                        datetime.fromisoformat(ts) if isinstance(ts, str) else ts for ts in value
                    ]

        if data_type is str:
            return cast(str, data_dict)

        if isinstance(data_type, type) and issubclass(data_type, BaseModel):
            return data_type(**cast(dict, data_dict))

        return cast(Cacheable, data_dict)

    async def get_cached_data(
        self,
        symbol: str,
        data_type: str,
        max_age_seconds: Optional[int] = None
    ) -> Optional[Cacheable]:
        """Retrieve cached data if available and not expired."""
        key = self._make_key("market_data", symbol, data_type)

        try:
            if self._use_redis:
                data_bytes = self.redis_json.get(key)  # type: ignore[union-attr]
                if not data_bytes:
                    return None
                timestamp_str = self.redis_client.get(f"{key}:timestamp")  # type: ignore[union-attr]
                if not timestamp_str:
                    return None
                cached_time = datetime.fromisoformat(timestamp_str)
                age_seconds = (datetime.now() - cached_time).total_seconds()
                if max_age_seconds and age_seconds > max_age_seconds:
                    return None
                data_str = data_bytes.decode("utf-8")
            else:
                entry = self._memory.get(key)
                if not entry:
                    # Try file cache
                    fp = self._file_path_for_key(key)
                    if fp.exists():
                        try:
                            payload = json.loads(fp.read_text())
                            cached_time = datetime.fromisoformat(payload["ts"])
                            ttl_seconds = payload.get("ttl")
                            data_str = payload["data"]
                            self._memory[key] = (cached_time, ttl_seconds, data_str)
                            entry = self._memory.get(key)
                        except Exception:
                            return None
                    if not entry:
                        return None
                cached_time, ttl_seconds, data_str = entry
                age_seconds = (datetime.now() - cached_time).total_seconds()
                if ttl_seconds is not None and age_seconds > ttl_seconds:
                    self._memory.pop(key, None)
                    try:
                        self._file_path_for_key(key).unlink(missing_ok=True)
                    except Exception:
                        pass
                    return None
                if max_age_seconds and age_seconds > max_age_seconds:
                    return None

            type_mapping = {
                "price": PriceData,
                "orderbook": OrderBookDepth,
                "futures": FuturesData,
                "coingecko": CoinGeckoData,
                "defillama": DefiLlamaData,
                "historical": HistoricalData,
                # raw/simple payloads
                "coingecko_id": str,
                "protocol_mapping": str,
            }

            data_class = type_mapping.get(data_type)
            if not data_class:
                # Allow arbitrary cache payloads (lists/dicts/strings) for extension points.
                return cast(Cacheable, json.loads(data_str))

            return self._deserialize_data(data_str, data_class)

        except Exception as e:
            logger.error(f"Error retrieving cached data for {symbol}:{data_type}: {e}")
            return None

    async def set_cached_data(
        self,
        symbol: str,
        data_type: str,
        data: Cacheable,
        ttl_seconds: Optional[int] = None
    ) -> bool:
        """Cache data with timestamp and TTL."""
        key = self._make_key("market_data", symbol, data_type)

        try:
            data_str = self._serialize_data(data)
            timestamp_str = datetime.now().isoformat()
            if self._use_redis:
                pipeline = self.redis_json.pipeline()  # type: ignore[union-attr]
                pipeline.set(key, data_str.encode("utf-8"))
                pipeline.set(f"{key}:timestamp", timestamp_str)
                if ttl_seconds:
                    pipeline.expire(key, ttl_seconds)
                    pipeline.expire(f"{key}:timestamp", ttl_seconds)
                pipeline.execute()
            else:
                self._memory[key] = (datetime.now(), ttl_seconds, data_str)
                # persist to file for cross-process cache
                try:
                    payload = {"ts": datetime.now().isoformat(), "ttl": ttl_seconds, "data": data_str}
                    self._file_path_for_key(key).write_text(json.dumps(payload))
                except Exception:
                    pass
            return True

        except Exception as e:
            logger.error(f"Error caching data for {symbol}:{data_type}: {e}")
            return False

    async def get_multiple_cached_data(
        self,
        symbols: list,
        data_type: str,
        max_age_seconds: Optional[int] = None
    ) -> Dict[str, Union[PriceData, OrderBookDepth, FuturesData, CoinGeckoData, DefiLlamaData, HistoricalData]]:
        """Retrieve cached data for multiple symbols."""
        results = {}
        for symbol in symbols:
            data = await self.get_cached_data(symbol, data_type, max_age_seconds)
            if data:
                results[symbol] = data
        return results

    async def invalidate_symbol_cache(self, symbol: str) -> bool:
        """Invalidate all cached data for a symbol."""
        try:
            pattern = f"market_data:{symbol}:*"
            if self._use_redis:
                keys = self.redis_client.keys(pattern)  # type: ignore[union-attr]
                if keys:
                    self.redis_client.delete(*keys)  # type: ignore[union-attr]
            else:
                keys = [k for k in self._memory.keys() if k.startswith(f"market_data:{symbol}:")]
                for k in keys:
                    self._memory.pop(k, None)
            return True

        except Exception as e:
            logger.error(f"Error invalidating cache for {symbol}: {e}")
            return False

    async def get_cache_stats(self) -> Dict[str, Any]:
        """Get cache statistics."""
        try:
            if self._use_redis:
                info = self.redis_client.info()  # type: ignore[union-attr]
                return {
                    "backend": "redis",
                    "connected_clients": info.get("connected_clients", 0),
                    "used_memory_human": info.get("used_memory_human", "0B"),
                    "total_keys": len(self.redis_client.keys("*")),  # type: ignore[union-attr]
                    "uptime_days": info.get("uptime_in_days", 0),
                }
            return {"backend": "memory", "total_keys": len(self._memory)}
        except Exception as e:
            logger.error(f"Error getting cache stats: {e}")
            return {}

    async def clear_expired_data(self) -> int:
        """Clear expired keys (Redis does this automatically, but this is for manual cleanup)."""
        # Redis handles expiration automatically, but we can implement custom logic if needed
        return 0

    def is_connected(self) -> bool:
        """Check if Redis connection is active."""
        if not self._use_redis:
            return False
        try:
            self.redis_client.ping()  # type: ignore[union-attr]
            return True
        except Exception:
            return False


# Global cache manager instance
cache_manager = CacheManager()