import numpy as np
from datetime import datetime

from src.data_fetchers.binance_klines_fetcher import get_klines
from src.models.market_data import MarketMetrics


class MetricsCalculator:
    async def calculate_metrics(self, symbol: str) -> MarketMetrics | None:
        try:
            klines = await get_klines(symbol)
            closes = np.array([float(k[4]) for k in klines])
            volumes = np.array([float(k[7]) for k in klines])

            # returns
            returns = np.diff(closes) / closes[:-1]

            # volatility
            vol_long = np.std(returns)
            vol_short = np.std(returns[-16:])
            volatility_compression = vol_short / max(vol_long, 1e-8)

            # volume momentum
            volume_momentum = volumes[-16:].mean() / max(volumes[:-16].mean(), 1)

            # range break
            range_high = closes[-32:-16].max()
            range_break = closes[-1] >= range_high * 0.998

            return MarketMetrics(
                symbol=symbol,
                timestamp=datetime.utcnow(),
                volume_momentum=volume_momentum,
                volatility_compression=volatility_compression,
                range_break=range_break,
            )

        except Exception:
            return None