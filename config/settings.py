"""Configuration settings for the Crypto Explosion Detector."""

import os
from typing import Dict, List, Optional

from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # API Keys
    binance_api_key: Optional[str] = Field(default=None, env="BINANCE_API_KEY")
    binance_secret_key: Optional[str] = Field(default=None, env="BINANCE_SECRET_KEY")
    coingecko_api_key: Optional[str] = Field(default=None, env="COINGECKO_API_KEY")
    glassnode_api_key: Optional[str] = Field(default=None, env="GLASSNODE_API_KEY")
    cryptoquant_api_key: Optional[str] = Field(default=None, env="CRYPTOQUANT_API_KEY")

    # Redis Configuration
    redis_host: str = Field(default="localhost", env="REDIS_HOST")
    redis_port: int = Field(default=6379, env="REDIS_PORT")
    redis_db: int = Field(default=0, env="REDIS_DB")
    redis_password: Optional[str] = Field(default=None, env="REDIS_PASSWORD")

    # Cache Settings
    cache_ttl_seconds: int = Field(default=900, env="CACHE_TTL_SECONDS")  # 15 minutes
    price_cache_ttl: int = Field(default=300, env="PRICE_CACHE_TTL")  # 5 minutes

    # API Rate Limits
    binance_rate_limit: int = Field(default=1000, env="BINANCE_RATE_LIMIT")
    coingecko_rate_limit: int = Field(default=50, env="COINGECKO_RATE_LIMIT")

    # Hard Filters
    min_volume_24h: float = Field(default=10_000_000, env="MIN_VOLUME_24H")
    min_market_cap: float = Field(default=30_000_000, env="MIN_MARKET_CAP")
    max_market_cap: float = Field(default=5_000_000_000, env="MAX_MARKET_CAP")
    min_order_book_depth: float = Field(default=500_000, env="MIN_ORDER_BOOK_DEPTH")
    max_funding_rate: float = Field(default=0.15, env="MAX_FUNDING_RATE")  # 0.15%
    max_fdv_ratio: float = Field(default=5.0, env="MAX_FDV_RATIO")

    # Scoring Weights
    volume_momentum_weight: float = Field(default=0.30, env="VOLUME_MOMENTUM_WEIGHT")
    derivatives_pressure_weight: float = Field(default=0.25, env="DERIVATIVES_PRESSURE_WEIGHT")
    volatility_compression_weight: float = Field(default=0.20, env="VOLATILITY_COMPRESSION_WEIGHT")
    liquidity_strength_weight: float = Field(default=0.15, env="LIQUIDITY_STRENGTH_WEIGHT")
    flow_signals_weight: float = Field(default=0.10, env="FLOW_SIGNALS_WEIGHT")

    # Explosion Conditions
    min_volume_expansion: float = Field(default=2.0, env="MIN_VOLUME_EXPANSION")
    max_price_change_24h: float = Field(default=0.20, env="MAX_PRICE_CHANGE_24H")  # 20%

    # Output Settings
    max_candidates: int = Field(default=20, env="MAX_CANDIDATES")
    min_explosion_score: float = Field(default=60.0, env="MIN_EXPLOSION_SCORE")

    # Universe Settings
    base_currencies: List[str] = Field(default=["USDT", "BUSD", "USDC"], env="BASE_CURRENCIES")
    excluded_symbols: List[str] = Field(default=["USDT", "BUSD", "USDC", "BTC", "ETH"], env="EXCLUDED_SYMBOLS")

    class Config:
        env_file = ".env"
        case_sensitive = False


# Global settings instance
settings = Settings()


# Derived settings for convenience
HARD_FILTERS = {
    "min_volume_24h": settings.min_volume_24h,
    "min_market_cap": settings.min_market_cap,
    "max_market_cap": settings.max_market_cap,
    "min_order_book_depth": settings.min_order_book_depth,
    "max_funding_rate": settings.max_funding_rate / 100,  # Convert to decimal
    "max_fdv_ratio": settings.max_fdv_ratio,
}

SCORING_WEIGHTS = {
    "volume_momentum": settings.volume_momentum_weight,
    "derivatives_pressure": settings.derivatives_pressure_weight,
    "volatility_compression": settings.volatility_compression_weight,
    "liquidity_strength": settings.liquidity_strength_weight,
    "flow_signals": settings.flow_signals_weight,
}

EXPLOSION_CONDITIONS = {
    "min_volume_expansion": settings.min_volume_expansion,
    "max_price_change_24h": settings.max_price_change_24h,
}