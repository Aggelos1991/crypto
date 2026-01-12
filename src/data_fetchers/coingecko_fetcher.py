import requests


COINGECKO_URL = "https://api.coingecko.com/api/v3/coins/markets"


def fetch_coingecko_markets():
    params = {
        "vs_currency": "usd",
        "order": "market_cap_desc",
        "per_page": 250,
        "page": 1,
        "sparkline": False,
        "price_change_percentage": "7d,30d",
    }

    response = requests.get(COINGECKO_URL, params=params, timeout=20)
    response.raise_for_status()
    return response.json()


def load_markets():
    return fetch_coingecko_markets()