"""FastAPI application for the Crypto Explosion Detector."""

import logging
from datetime import datetime
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from src.utils.discovery_engine import discovery_engine
from src.models.market_data import ExplosionCandidate

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="Crypto Explosion Detector",
    description="Production-grade altcoin discovery system for explosive upside opportunities",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify allowed origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CandidateResponse(BaseModel):
    """Response model for explosion candidates."""
    symbol: str
    current_price: float
    market_cap: float
    fully_diluted_valuation: Optional[float]
    explosion_score: float
    key_triggers: List[str]
    bullish_thesis: str
    risk_flags: List[str]
    ideal_accumulation_zone: str
    invalidation_conditions: List[str]
    last_updated: datetime
    data_quality_score: float


class DiscoveryResponse(BaseModel):
    """Response model for discovery endpoint."""
    candidates: List[CandidateResponse]
    total_candidates: int
    generated_at: datetime
    min_score_threshold: float


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": "Crypto Explosion Detector API",
        "version": "0.1.0",
        "docs": "/docs"
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "timestamp": datetime.now(),
        "version": "0.1.0"
    }


@app.get("/discover", response_model=DiscoveryResponse)
async def discover_candidates(
    min_score: Optional[float] = Query(60.0, description="Minimum explosion score threshold"),
    max_candidates: Optional[int] = Query(20, description="Maximum number of candidates to return")
):
    """
    Discover explosive altcoin opportunities.

    Returns the top-ranked candidates based on objective market mechanics.
    Each candidate includes detailed analysis and risk assessment.
    """
    try:
        logger.info(f"Discovery request: min_score={min_score}, max_candidates={max_candidates}")

        # Run discovery
        candidates = await discovery_engine.discover_candidates()

        # Apply custom filters
        if min_score:
            candidates = [c for c in candidates if c.explosion_score >= min_score]

        candidates = candidates[:max_candidates] if max_candidates else candidates

        # Convert to response format
        candidate_responses = []
        for candidate in candidates:
            candidate_responses.append(CandidateResponse(
                symbol=candidate.symbol,
                current_price=candidate.current_price,
                market_cap=candidate.market_cap,
                fully_diluted_valuation=candidate.fully_diluted_valuation,
                explosion_score=round(candidate.explosion_score, 2),
                key_triggers=candidate.key_triggers,
                bullish_thesis=candidate.bullish_thesis,
                risk_flags=candidate.risk_flags,
                ideal_accumulation_zone=candidate.ideal_accumulation_zone,
                invalidation_conditions=candidate.invalidation_conditions,
                last_updated=candidate.last_updated,
                data_quality_score=round(candidate.data_quality_score, 3)
            ))

        response = DiscoveryResponse(
            candidates=candidate_responses,
            total_candidates=len(candidate_responses),
            generated_at=datetime.now(),
            min_score_threshold=min_score
        )

        logger.info(f"Discovery complete: found {len(candidate_responses)} candidates")
        return response

    except Exception as e:
        logger.error(f"Error in discovery endpoint: {e}")
        raise HTTPException(status_code=500, detail=f"Discovery failed: {str(e)}")


@app.get("/candidate/{symbol}")
async def get_candidate_details(symbol: str):
    """
    Get detailed analysis for a specific candidate.

    Returns comprehensive metrics and analysis for a single asset.
    """
    try:
        logger.info(f"Requesting details for symbol: {symbol}")

        # This would typically cache results or recalculate
        # For now, return from latest discovery
        candidates = await discovery_engine.discover_candidates()
        candidate = next((c for c in candidates if c.symbol.upper() == symbol.upper()), None)

        if not candidate:
            raise HTTPException(status_code=404, detail=f"Candidate {symbol} not found")

        # Return detailed candidate data
        return {
            "symbol": candidate.symbol,
            "current_price": candidate.current_price,
            "market_cap": candidate.market_cap,
            "fully_diluted_valuation": candidate.fully_diluted_valuation,
            "explosion_score": round(candidate.explosion_score, 2),
            "component_scores": {
                "volume_momentum": round(candidate.volume_momentum_score, 2),
                "derivatives_pressure": round(candidate.derivatives_pressure_score, 2),
                "volatility_compression": round(candidate.volatility_compression_score, 2),
                "liquidity_strength": round(candidate.liquidity_strength_score, 2),
                "flow_signals": round(candidate.flow_signals_score, 2),
            },
            "metrics": {
                "volume_momentum_7d": round(candidate.metrics.volume_momentum_7d, 2),
                "volume_momentum_30d": round(candidate.metrics.volume_momentum_30d, 2),
                "oi_expansion_rate": round(candidate.metrics.oi_expansion_rate, 4),
                "funding_rate_anomaly": round(candidate.metrics.funding_rate_anomaly, 6),
                "bid_ask_depth_2pct": round(candidate.metrics.bid_ask_depth_2pct, 2),
                "slippage_50k": round(candidate.metrics.slippage_50k, 3) if candidate.metrics.slippage_50k else None,
                "slippage_100k": round(candidate.metrics.slippage_100k, 3) if candidate.metrics.slippage_100k else None,
                "atr_14_over_30": round(candidate.metrics.atr_14_over_30, 3),
                "bb_width_compression": round(candidate.metrics.bb_width_compression, 3),
                "range_contraction": candidate.metrics.range_contraction,
                "liquidity_to_market_cap_ratio": round(candidate.metrics.liquidity_to_market_cap_ratio, 6),
                "fdv_dilution_risk": round(candidate.metrics.fdv_dilution_risk, 2),
            },
            "analysis": {
                "key_triggers": candidate.key_triggers,
                "bullish_thesis": candidate.bullish_thesis,
                "risk_flags": candidate.risk_flags,
                "ideal_accumulation_zone": candidate.ideal_accumulation_zone,
                "invalidation_conditions": candidate.invalidation_conditions,
            },
            "metadata": {
                "last_updated": candidate.last_updated,
                "data_quality_score": round(candidate.data_quality_score, 3),
            }
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error getting candidate details for {symbol}: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get candidate details: {str(e)}")


@app.get("/universe")
async def get_universe():
    """Get the current investment universe."""
    try:
        universe = await discovery_engine._build_universe(max_symbols=250)
        return {
            "total_assets": len(universe),
            "active_assets": len([a for a in universe if a.is_active]),
            "assets": [
                {
                    "symbol": asset.symbol,
                    "coingecko_id": asset.coingecko_id,
                    "binance_symbol": asset.binance_symbol,
                    "is_active": asset.is_active
                }
                for asset in universe
            ]
        }
    except Exception as e:
        logger.error(f"Error getting universe: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get universe: {str(e)}")


@app.get("/cache/stats")
async def get_cache_stats():
    """Get cache statistics."""
    try:
        from src.caching.cache_manager import cache_manager
        stats = await cache_manager.get_cache_stats()
        return stats
    except Exception as e:
        logger.error(f"Error getting cache stats: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to get cache stats: {str(e)}")


# Error handlers
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    """Global exception handler."""
    logger.error(f"Unhandled exception: {exc}")
    return {
        "error": "Internal server error",
        "detail": str(exc) if app.debug else "An unexpected error occurred"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        log_level="info"
    )