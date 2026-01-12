import argparse
import asyncio
import json

from src.data_fetchers.coingecko_fetcher import load_markets
from src.utils.discovery_engine import DiscoveryEngine
from src.backtest.backtest_engine import backtest_symbol


async def run_scan(top_n: int):
    markets = load_markets()
    engine = DiscoveryEngine(markets)
    results = await engine.discover_scan(top_n)
    print(json.dumps(results, indent=2))


def run_backtest(symbol: str):
    result = backtest_symbol(symbol)
    print(json.dumps(result, indent=2))


def main():
    parser = argparse.ArgumentParser(description="Crypto Breakout Scanner")
    subparsers = parser.add_subparsers(dest="command", required=True)

    scan_parser = subparsers.add_parser("scan", help="Scan markets")
    scan_parser.add_argument("--top", type=int, default=20)

    backtest_parser = subparsers.add_parser("backtest", help="Backtest symbol")
    backtest_parser.add_argument("--symbol", type=str, required=True)

    args = parser.parse_args()

    if args.command == "scan":
        asyncio.run(run_scan(args.top))

    elif args.command == "backtest":
        run_backtest(args.symbol)


if __name__ == "__main__":
    main()