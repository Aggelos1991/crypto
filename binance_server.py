"""
Standalone Binance Portfolio Server (Production Secure)
Run with: python binance_server.py

Environment variables required:
- BINANCE_API_KEY: Your Binance API key
- BINANCE_SECRET_KEY: Your Binance secret key
- BINANCE_TESTNET: Set to "true" for testnet (optional)
"""

import os
import hmac
import hashlib
import time
import asyncio
from typing import Optional
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

app = FastAPI(title="Binance Portfolio Proxy")

# CORS - allow dashboard to connect
# In production, restrict this to your actual domain
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BINANCE_API = "https://api.binance.com"
BINANCE_TESTNET = "https://testnet.binance.vision"
STABLECOINS = {"USDT", "USDC", "BUSD", "DAI", "TUSD", "FDUSD", "USD", "EUR"}

# Load API keys from environment
API_KEY = os.getenv("BINANCE_API_KEY", "")
SECRET_KEY = os.getenv("BINANCE_SECRET_KEY", "")
USE_TESTNET = os.getenv("BINANCE_TESTNET", "false").lower() == "true"


class Position(BaseModel):
    symbol: str
    asset: str
    quantity: float
    avgPrice: float
    currentPrice: float
    value: float
    pnl: float
    pnlPercent: float
    change24h: float = 0.0


class PortfolioResponse(BaseModel):
    positions: list[Position]
    total_value: float
    total_pnl: float


class ConfigStatus(BaseModel):
    configured: bool
    testnet: bool
    message: str


def create_signature(query_string: str, secret_key: str) -> str:
    """Create HMAC SHA256 signature for Binance API."""
    return hmac.new(
        secret_key.encode("utf-8"),
        query_string.encode("utf-8"),
        hashlib.sha256
    ).hexdigest()


async def get_cost_basis_from_trades(
    client: httpx.AsyncClient,
    base_url: str,
    api_key: str,
    secret_key: str,
    symbol: str,
    current_quantity: float
) -> Optional[float]:
    """
    Calculate average cost basis from trade history.
    Uses FIFO method working backwards from most recent trades.
    """
    try:
        timestamp = int(time.time() * 1000)
        query = f"symbol={symbol}&timestamp={timestamp}&limit=1000"
        signature = create_signature(query, secret_key)
        
        response = await client.get(
            f"{base_url}/api/v3/myTrades",
            params={
                "symbol": symbol, 
                "timestamp": timestamp, 
                "limit": 1000, 
                "signature": signature
            },
            headers={"X-MBX-APIKEY": api_key},
        )
        
        if response.status_code != 200:
            print(f"Trade history error for {symbol}: {response.status_code} - {response.text}")
            return None
        
        trades = response.json()
        if not trades:
            return None
        
        # Sort by time descending (most recent first)
        trades.sort(key=lambda x: x.get("time", 0), reverse=True)
        
        # Calculate weighted average from buys that make up current position
        remaining_qty = current_quantity
        total_cost = 0.0
        total_qty = 0.0
        
        for trade in trades:
            is_buyer = trade.get("isBuyer", False)
            qty = float(trade.get("qty", 0))
            price = float(trade.get("price", 0))
            commission = float(trade.get("commission", 0))
            commission_asset = trade.get("commissionAsset", "")
            
            if is_buyer and remaining_qty > 0:
                # Calculate how much of this trade to count
                used_qty = min(qty, remaining_qty)
                
                # Include commission if paid in the same asset
                effective_qty = used_qty
                if commission_asset == symbol.replace("USDT", "").replace("BUSD", ""):
                    effective_qty = used_qty - (commission * used_qty / qty) if qty > 0 else used_qty
                
                total_cost += used_qty * price
                total_qty += used_qty
                remaining_qty -= used_qty
                
                if remaining_qty <= 0:
                    break
            elif not is_buyer:
                # Sells reduce the position we need to account for
                # This is simplified - a proper FIFO would be more complex
                pass
        
        if total_qty > 0:
            avg_price = total_cost / total_qty
            print(f"✅ {symbol}: Found cost basis ${avg_price:.8f} from {len(trades)} trades")
            return avg_price
        
        return None
        
    except Exception as e:
        print(f"❌ Error fetching trades for {symbol}: {e}")
        return None


@app.get("/api/status", response_model=ConfigStatus)
async def get_status():
    """Check if API keys are configured."""
    if not API_KEY or not SECRET_KEY:
        return ConfigStatus(
            configured=False,
            testnet=USE_TESTNET,
            message="API keys not configured. Set BINANCE_API_KEY and BINANCE_SECRET_KEY environment variables."
        )
    return ConfigStatus(
        configured=True,
        testnet=USE_TESTNET,
        message="API keys configured and ready"
    )


@app.get("/api/portfolio", response_model=PortfolioResponse)
async def get_portfolio():
    """
    Fetch portfolio positions from Binance with real P&L.
    API keys are read from environment variables (secure).
    """
    if not API_KEY or not SECRET_KEY:
        raise HTTPException(
            status_code=503, 
            detail="API keys not configured. Set BINANCE_API_KEY and BINANCE_SECRET_KEY environment variables."
        )
    
    base_url = BINANCE_TESTNET if USE_TESTNET else BINANCE_API
    timestamp = int(time.time() * 1000)
    
    async with httpx.AsyncClient(timeout=60.0) as client:
        try:
            # 1. Get account balances
            query = f"timestamp={timestamp}"
            signature = create_signature(query, SECRET_KEY)
            
            account_response = await client.get(
                f"{base_url}/api/v3/account",
                params={"timestamp": timestamp, "signature": signature},
                headers={"X-MBX-APIKEY": API_KEY},
            )
            
            if account_response.status_code == 401:
                raise HTTPException(status_code=401, detail="Invalid API Key")
            elif account_response.status_code == 400:
                error = account_response.json()
                raise HTTPException(status_code=400, detail=error.get("msg", "Bad request"))
            elif account_response.status_code != 200:
                raise HTTPException(
                    status_code=account_response.status_code,
                    detail=f"Binance API error: {account_response.text}"
                )
            
            account_data = account_response.json()
            
            # 2. Get all ticker prices AND 24h changes
            prices_response = await client.get(f"{base_url}/api/v3/ticker/24hr")
            prices_data = prices_response.json()
            
            # Build maps for price and 24h change
            price_map = {}
            change_map = {}
            for p in prices_data:
                symbol = p["symbol"]
                price_map[symbol] = float(p["lastPrice"])
                change_map[symbol] = float(p.get("priceChangePercent", 0))
            
            # 3. Filter non-zero balances
            assets_to_process = []
            for balance in account_data["balances"]:
                asset = balance["asset"]
                free = float(balance["free"])
                locked = float(balance["locked"])
                quantity = free + locked
                
                if quantity <= 0 or asset in STABLECOINS:
                    continue
                
                # Find trading pair
                symbol = f"{asset}USDT"
                current_price = price_map.get(symbol)
                
                if not current_price:
                    symbol = f"{asset}BUSD"
                    current_price = price_map.get(symbol)
                
                if not current_price:
                    symbol = f"{asset}FDUSD"
                    current_price = price_map.get(symbol)
                
                if not current_price:
                    continue
                
                value = quantity * current_price
                
                # Skip tiny positions (< $1)
                if value < 1:
                    continue
                
                assets_to_process.append({
                    "asset": asset,
                    "symbol": symbol,
                    "quantity": quantity,
                    "current_price": current_price,
                    "value": value,
                    "change_24h": change_map.get(symbol, 0)
                })
            
            # 4. Fetch trade history for each asset (in parallel)
            async def process_asset(asset_info):
                symbol = asset_info["symbol"]
                quantity = asset_info["quantity"]
                current_price = asset_info["current_price"]
                value = asset_info["value"]
                
                # Get cost basis from trades
                avg_price = await get_cost_basis_from_trades(
                    client, base_url, API_KEY, SECRET_KEY,
                    symbol, quantity
                )
                
                # If no trade history, use current price (0% P&L)
                if avg_price is None or avg_price <= 0:
                    avg_price = current_price
                
                cost = quantity * avg_price
                pnl = value - cost
                pnl_percent = (pnl / cost) * 100 if cost > 0 else 0
                
                return Position(
                    symbol=symbol,
                    asset=asset_info["asset"],
                    quantity=quantity,
                    avgPrice=avg_price,
                    currentPrice=current_price,
                    value=value,
                    pnl=pnl,
                    pnlPercent=pnl_percent,
                    change24h=asset_info["change_24h"]
                )
            
            # Process all assets
            positions = await asyncio.gather(*[process_asset(a) for a in assets_to_process])
            positions = list(positions)
            
            # Sort by value descending
            positions.sort(key=lambda p: p.value, reverse=True)
            
            # Calculate totals
            total_value = sum(p.value for p in positions)
            total_cost = sum(p.quantity * p.avgPrice for p in positions)
            total_pnl = total_value - total_cost
            
            print(f"\n📊 Portfolio Summary:")
            print(f"   Total Value: ${total_value:.2f}")
            print(f"   Total P&L: ${total_pnl:.2f}")
            for p in positions:
                print(f"   {p.asset}: ${p.value:.2f} | P&L: {p.pnlPercent:+.2f}% | 24h: {p.change24h:+.2f}%")
            
            return PortfolioResponse(
                positions=positions,
                total_value=total_value,
                total_pnl=total_pnl
            )
            
        except httpx.RequestError as e:
            raise HTTPException(status_code=500, detail=f"Network error: {str(e)}")
        except HTTPException:
            raise
        except Exception as e:
            print(f"Error: {e}")
            raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "binance-portfolio-proxy"}


if __name__ == "__main__":
    print("\n🚀 Starting Binance Portfolio Server (Secure Mode)...")
    print("📡 Dashboard can connect at: http://localhost:8000")
    
    if API_KEY and SECRET_KEY:
        print("✅ API Keys loaded from environment")
        if USE_TESTNET:
            print("⚠️  Using TESTNET mode")
    else:
        print("⚠️  API Keys NOT configured!")
        print("   Set environment variables:")
        print("   - BINANCE_API_KEY=your_api_key")
        print("   - BINANCE_SECRET_KEY=your_secret_key")
        print("   Or create a .env file in this directory\n")
    
    uvicorn.run(app, host="0.0.0.0", port=8000)
