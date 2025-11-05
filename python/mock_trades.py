#!/usr/bin/env python3
"""
Mock WebSocket server that simulates trading position updates.
Run with: python python/mock_trades.py
"""

import asyncio
import websockets
import json
import random
from datetime import datetime
from typing import Set

# Configuration
HOST = "localhost"
PORT = 8765
UPDATE_INTERVAL = 1.5  # seconds between updates

# Asset configurations
ASSETS = {
    "BTC": {"base": "USDT", "category": "crypto", "price_range": (40000, 60000)},
    "ETH": {"base": "USDT", "category": "crypto", "price_range": (2000, 4000)},
    "EUR": {"base": "USD", "category": "forex", "price_range": (1.05, 1.15)},
    "GBP": {"base": "USD", "category": "forex", "price_range": (1.20, 1.35)},
    "AAPL": {"base": "USD", "category": "stocks", "price_range": (150, 200)},
    "TSLA": {"base": "USD", "category": "stocks", "price_range": (200, 300)},
}

DIRECTIONS = ["long", "short"]
CATEGORIES = ["crypto", "forex", "stocks"]

# Track active positions
active_positions: Set[str] = set()
position_data = {}  # position_id -> position info
position_update_count = {}  # position_id -> number of price updates sent


def generate_position_id(asset: str) -> str:
    """Generate a unique position ID."""
    timestamp = int(datetime.now().timestamp() * 1000)
    return f"{asset}{timestamp}"


def generate_open_message() -> dict:
    """Generate a random 'open' position message."""
    asset = random.choice(list(ASSETS.keys()))
    config = ASSETS[asset]
    direction = random.choice(DIRECTIONS)
    
    entry_price = random.uniform(*config["price_range"])
    quantity = random.uniform(0.1, 2.0)
    # Fees may or may not be present - sometimes 0, sometimes a value
    fees = random.choice([0, random.uniform(1, 10)])
    position_id = generate_position_id(asset)
    
    active_positions.add(position_id)
    position_data[position_id] = {
        "asset": asset,
        "base": config["base"],
        "direction": direction,
        "category": config["category"],
        "entry_price": entry_price,
        "quantity": quantity,
        "fees": fees,
        "current_price": entry_price,  # Initialize current price to entry price
    }
    position_update_count[position_id] = 0  # Track number of price updates sent
    
    message = {
        "type": "open",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "position_id": position_id,
        "asset": asset,
        "base": config["base"],
        "direction": direction,
        "category": config["category"],
        "entry_price": round(entry_price, 8),
        "quantity": round(quantity, 8),
    }
    
    # Only include fees if non-zero
    if fees > 0:
        message["fees"] = round(fees, 8)
    
    return message


def generate_price_update_for_position(position_id: str) -> dict:
    """Generate a price update message for a specific position."""
    if position_id not in active_positions:
        return None
    
    position = position_data[position_id]
    config = ASSETS[position["asset"]]
    
    # Get current price (start from entry if first update, otherwise use last current_price)
    current_base_price = position.get("current_price", position["entry_price"])
    entry_price = position["entry_price"]
    
    # Each update should show a noticeable change
    # Update 1: small random move (±2-4% from entry)
    # Update 2: medium random move (±4-6% from entry)
    # Update 3: larger random move (±6-10% from entry)
    update_num = position_update_count.get(position_id, 0) + 1
    
    # Generate a random variation percentage (positive or negative)
    if update_num == 1:
        variation = random.uniform(-0.04, 0.04)  # ±2-4%
    elif update_num == 2:
        variation = random.uniform(-0.06, 0.06)  # ±4-6%
    else:  # update_num == 3
        variation = random.uniform(-0.10, 0.10)  # ±6-10%
    
    # Calculate new price: start from entry price and apply random variation
    # This ensures each update is different and noticeable
    new_price = entry_price * (1 + variation)
    
    # Clamp to valid price range
    new_price = max(config["price_range"][0], min(config["price_range"][1], new_price))
    
    # Round to reasonable precision
    current_price = round(new_price, 8)
    
    # Store current price for next update (but next update will recalculate from entry)
    position["current_price"] = current_price
    
    message = {
        "type": "price_update",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "position_id": position_id,
        "current_price": current_price,
    }
    
    print(f"    Price update: entry={entry_price:.2f}, new={current_price:.2f}, change={((current_price - entry_price) / entry_price * 100):.2f}%")
    
    return message


def generate_close_message_for_position(position_id: str) -> dict:
    """Generate a 'close' message for a specific position."""
    if position_id not in active_positions:
        return None
    
    position = position_data[position_id]
    config = ASSETS[position["asset"]]
    
    # Use current_price as close_price, or generate a final price
    current_price = position.get("current_price", position["entry_price"])
    entry_price = position["entry_price"]
    
    # Close price should be close to current_price, with small final variation
    final_variation = random.uniform(-0.02, 0.02)  # ±2% final variation
    close_price = current_price * (1 + final_variation)
    close_price = max(config["price_range"][0], min(config["price_range"][1], close_price))
    
    # Exit fees may or may not be present - sometimes 0, sometimes a value
    additional_fees = random.choice([0, random.uniform(0.5, 5.0)])
    
    # Remove from active positions
    active_positions.remove(position_id)
    del position_data[position_id]
    
    message = {
        "type": "close",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "position_id": position_id,
        "close_price": round(close_price, 8),
    }
    
    # Only include fees if non-zero
    if additional_fees > 0:
        message["fees"] = round(additional_fees, 8)
    
    return message


async def handle_client(websocket, path):
    """Handle a WebSocket client connection."""
    client_addr = websocket.remote_address
    print(f"Client connected: {client_addr}")
    
    try:
        while True:
            # Find positions that need updates
            positions_needing_updates = [
                pid for pid in active_positions 
                if position_update_count.get(pid, 0) < 3
            ]
            
            # Find positions ready to close (have had 3 updates)
            positions_ready_to_close = [
                pid for pid in active_positions 
                if position_update_count.get(pid, 0) >= 3
            ]
            
            message = None
            
            # Priority 1: Send price updates to positions that need them
            if positions_needing_updates:
                position_id = random.choice(positions_needing_updates)
                message = generate_price_update_for_position(position_id)
                if message:
                    position_update_count[position_id] = position_update_count.get(position_id, 0) + 1
                    print(f"  [Update {position_update_count[position_id]}/3 for {position_id}]")
            
            # Priority 2: Close positions that are ready
            elif positions_ready_to_close:
                position_id = random.choice(positions_ready_to_close)
                message = generate_close_message_for_position(position_id)
                if message:
                    # Clean up tracking
                    del position_update_count[position_id]
            
            # Priority 3: Open new position if we have space or no active positions
            else:
                message = generate_open_message()
            
            if message:
                await websocket.send(json.dumps(message))
                print(f"Sent to {client_addr}: {message['type']} - {message.get('position_id', 'N/A')}")
            
            # Wait before next update
            await asyncio.sleep(random.uniform(UPDATE_INTERVAL * 0.5, UPDATE_INTERVAL * 1.5))
            
    except websockets.exceptions.ConnectionClosed:
        print(f"Client disconnected: {client_addr}")
    except Exception as e:
        print(f"Error handling client {client_addr}: {e}")


async def main():
    """Start the WebSocket server."""
    uri = f"ws://{HOST}:{PORT}"
    print(f"Starting mock WebSocket server at {uri}")
    print(f"Update interval: {UPDATE_INTERVAL} seconds")
    print("Press Ctrl+C to stop")
    
    async with websockets.serve(handle_client, HOST, PORT):
        await asyncio.Future()  # run forever


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nServer stopped.")
