"""Unit tests for metrics calculation."""

from datetime import datetime
from unittest.mock import Mock

from src.metrics.metrics_calculator import metrics_calculator
from src.models.market_data import FuturesData, OrderBookDepth, PriceData


class TestMetricsCalculator:
    """Test metrics calculation functionality."""

    def test_calculate_slippage_simulation(self):
        """Test slippage simulation for order sizes."""
        # Create mock order book
        order_book = OrderBookDepth(
            symbol="ADAUSDT",
            bids=[[0.45, 1000], [0.44, 2000], [0.43, 3000]],
            asks=[[0.46, 1000], [0.47, 2000], [0.48, 3000]],
            timestamp=datetime.now(),
        )

        base_price = 0.45
        order_size_usd = 50000  # $50k order

        slippage = metrics_calculator._simulate_slippage(
            order_book, base_price, order_size_usd
        )

        assert slippage is not None
        assert slippage >= 0  # Slippage should be positive or zero

    def test_apply_hard_filters(self):
        """Test hard filter application."""
        # Create passing data
        price_data = PriceData(
            symbol="ADAUSDT",
            price=0.45,
            timestamp=datetime.now(),
            volume_24h=15_000_000,  # $15M > $10M minimum
            price_change_24h=5.0,
            price_change_percent_24h=5.0
        )

        order_book = OrderBookDepth(
            symbol="ADAUSDT",
            # Make sure depth within ±2% exceeds $500k
            bids=[[0.45, 800_000], [0.449, 800_000]],
            asks=[[0.451, 800_000], [0.452, 800_000]],
            timestamp=datetime.now(),
        )

        futures_data = FuturesData(
            symbol="ADAUSDT",
            open_interest=1_000_000,
            open_interest_value=450_000_000,
            funding_rate=0.0001,
            long_short_ratio=1.0,
            open_interest_24h_ago=900_000,
            timestamp=datetime.now(),
        )

        # Mock coingecko data
        coingecko_data = Mock()
        coingecko_data.market_cap = 50_000_000  # $50M > $30M minimum
        coingecko_data.fully_diluted_valuation = 200_000_000  # FDV ratio = 4 < 5

        passed, failures = metrics_calculator.apply_hard_filters(
            price_data, order_book, futures_data, coingecko_data
        )

        assert passed == True
        assert len(failures) == 0

    def test_hard_filters_volume_failure(self):
        """Test hard filter failure on volume."""
        price_data = PriceData(
            symbol="ADAUSDT",
            price=0.45,
            timestamp=datetime.now(),
            volume_24h=5_000_000,  # $5M < $10M minimum - should fail
            price_change_24h=5.0,
            price_change_percent_24h=5.0
        )

        order_book = OrderBookDepth(
            symbol="ADAUSDT",
            bids=[[0.45, 800_000]],
            asks=[[0.46, 800_000]],
            timestamp=datetime.now(),
        )

        futures_data = FuturesData(
            symbol="ADAUSDT",
            open_interest=1_000_000,
            open_interest_value=450_000_000,
            funding_rate=0.0001,
            long_short_ratio=1.0,
            open_interest_24h_ago=900_000,
            timestamp=datetime.now(),
        )

        coingecko_data = Mock()
        coingecko_data.market_cap = 50_000_000
        coingecko_data.fully_diluted_valuation = 200_000_000

        passed, failures = metrics_calculator.apply_hard_filters(
            price_data, order_book, futures_data, coingecko_data
        )

        assert passed == False
        assert len(failures) > 0
        assert any("Volume" in f for f in failures)

    def test_hard_filters_market_cap_failure(self):
        """Test hard filter failure on market cap."""
        price_data = PriceData(
            symbol="ADAUSDT",
            price=0.45,
            timestamp=datetime.now(),
            volume_24h=15_000_000,
            price_change_24h=5.0,
            price_change_percent_24h=5.0
        )

        order_book = OrderBookDepth(
            symbol="ADAUSDT",
            bids=[[0.45, 800_000]],
            asks=[[0.46, 800_000]],
            timestamp=datetime.now(),
        )

        futures_data = FuturesData(
            symbol="ADAUSDT",
            open_interest=1_000_000,
            open_interest_value=450_000_000,
            funding_rate=0.0001,
            long_short_ratio=1.0,
            open_interest_24h_ago=900_000,
            timestamp=datetime.now(),
        )

        coingecko_data = Mock()
        coingecko_data.market_cap = 10_000_000  # $10M < $30M minimum - should fail
        coingecko_data.fully_diluted_valuation = 20_000_000

        passed, failures = metrics_calculator.apply_hard_filters(
            price_data, order_book, futures_data, coingecko_data
        )

        assert passed == False
        assert len(failures) > 0
        assert any("Market cap" in f for f in failures)