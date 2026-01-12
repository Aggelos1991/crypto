from dataclasses import dataclass
from datetime import datetime


@dataclass
class MarketMetrics:
    symbol: str
    timestamp: datetime

    volume_momentum: float
    volatility_compression: float
    range_break: bool