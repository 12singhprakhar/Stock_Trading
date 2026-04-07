from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List
from datetime import datetime, timezone
import uuid

from database import client, trades_collection
from market_engine import MarketDataProvider

app = FastAPI(title="Market Engine API")

# Configure CORS for Vite frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class TradeResult(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()), alias="_id")
    ticker: str
    price: float
    agent: str
    action: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Config:
        populate_by_name = True

from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

# The frontend code will be placed in the 'dist' directory by the Docker build
static_dir = os.path.join(os.path.dirname(__file__), "dist")

if os.path.exists(static_dir):
    # Mount the assets directory specifically
    assets_dir = os.path.join(static_dir, "assets")
    if os.path.exists(assets_dir):
        app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    # Serve index.html or other static files at the root level
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Prevent accessing files outside of static_dir
        if ".." in full_path:
            return FileResponse(os.path.join(static_dir, "index.html"))
            
        file_path = os.path.join(static_dir, full_path)
        if os.path.exists(file_path) and os.path.isfile(file_path):
            return FileResponse(file_path)
            
        # Fallback to index.html for React Router
        return FileResponse(os.path.join(static_dir, "index.html"))

@app.post("/tick")
async def process_tick():
    # Evaluate market
    evaluations = MarketDataProvider.evaluate()
    recorded_trades = []
    
    for evaluation in evaluations:
        if evaluation["action"] != "HOLD": # Only record buys and sells
            trade = TradeResult(**evaluation)
            trade_dict = trade.model_dump(by_alias=True) # use model_dump in v2
            await trades_collection.insert_one(trade_dict)
            recorded_trades.append(trade)
            
    return {"message": "Tick processed", "trades_recorded": len(recorded_trades), "details": recorded_trades}

@app.get("/trades", response_model=List[TradeResult])
async def get_trades(limit: int = 50):
    trades_cursor = trades_collection.find().sort("timestamp", -1).limit(limit)
    trades = await trades_cursor.to_list(length=limit)
    return trades
