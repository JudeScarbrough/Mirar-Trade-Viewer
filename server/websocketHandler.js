import WebSocket from 'ws';
import * as db from './db.js';

/**
 * WebSocket handler for managing trade position updates
 */
class WebSocketHandler {
  constructor() {
    this.ws = null;
    this.url = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectDelay = 3000;
    this.isConnecting = false;
    this.shouldReconnect = false;
    this.onPositionUpdate = null;
    this.onConnectionChange = null;
  }

  /**
   * Set callback for position updates
   */
  setPositionUpdateCallback(callback) {
    this.onPositionUpdate = callback;
  }

  /**
   * Set callback for connection state changes
   */
  setConnectionChangeCallback(callback) {
    this.onConnectionChange = callback;
  }

  /**
   * Connect to WebSocket server
   */
  connect(url) {
    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
      return;
    }

    this.url = url;
    this.isConnecting = true;
    this.shouldReconnect = true;
    this.reconnectAttempts = 0;

    try {
      this.ws = new WebSocket(url);

      this.ws.on('open', () => {
        console.log('[WebSocket Handler] Backend WebSocket connected to:', url);
        this.isConnecting = false;
        this.reconnectAttempts = 0;
        if (this.onConnectionChange) {
          this.onConnectionChange({ connected: true, url });
        }
      });

      this.ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          console.log('[WebSocket Handler] Received message:', message.type, message.position_id || 'N/A');
          this.handleMessage(message);
        } catch (error) {
          console.error('[WebSocket Handler] Error parsing WebSocket message:', error);
        }
      });

      this.ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.isConnecting = false;
        if (this.onConnectionChange) {
          this.onConnectionChange({ connected: false, error: error.message });
        }
      });

      this.ws.on('close', () => {
        console.log('WebSocket disconnected');
        this.isConnecting = false;
        if (this.onConnectionChange) {
          this.onConnectionChange({ connected: false });
        }

        // Attempt to reconnect if we should
        if (this.shouldReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);
          setTimeout(() => {
            if (this.shouldReconnect) {
              this.connect(this.url);
            }
          }, this.reconnectDelay);
        }
      });
    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      this.isConnecting = false;
      if (this.onConnectionChange) {
        this.onConnectionChange({ connected: false, error: error.message });
      }
    }
  }

  /**
   * Disconnect from WebSocket server
   */
  disconnect() {
    this.shouldReconnect = false;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.onConnectionChange) {
      this.onConnectionChange({ connected: false });
    }
  }

  /**
   * Handle incoming WebSocket messages
   */
  handleMessage(message) {
    const { type, position_id } = message;

    switch (type) {
      case 'open':
        this.handleOpenPosition(message);
        break;

      case 'update':
        this.handleUpdatePosition(message);
        break;

      case 'price_update':
        this.handlePriceUpdate(message);
        break;

      case 'close':
        this.handleClosePosition(message);
        break;

      default:
        console.warn('Unknown message type:', type);
    }

    // Notify listeners of position update
    if (this.onPositionUpdate) {
      this.onPositionUpdate({ type, position_id });
    }
  }

  /**
   * Handle open position message
   */
  handleOpenPosition(data) {
    const {
      position_id,
      asset,
      base,
      direction,
      category,
      entry_price,
      quantity,
      fees = 0,  // Default to 0 if not provided
      entry_fees = fees,  // Use fees if entry_fees not provided
      timestamp,
    } = data;

    // Ensure fees default to 0 if not present
    const entryFees = entry_fees !== undefined ? entry_fees : (fees !== undefined ? fees : 0);

    // Check if position already exists
    const existing = db.getOpenPositions().find(p => p.position_id === position_id);

    if (existing) {
      // Update existing position
      db.updatePosition(position_id, {
        entry_price,
        quantity,
        fees: entryFees,
        entry_fees: entryFees,
      });
    } else {
      // Add new position
      db.addPosition({
        position_id,
        asset,
        base,
        direction,
        category,
        entry_price,
        quantity,
        fees: entryFees,
      });
    }

    // Log timestamp if provided
    if (timestamp) {
      console.log(`Position ${position_id} opened at ${timestamp}`);
    }
  }

  /**
   * Handle update position message
   */
  handleUpdatePosition(data) {
    const { position_id, type, timestamp, ...updates } = data;

    // Remove metadata from updates
    delete updates.type;
    delete updates.timestamp;

    db.updatePosition(position_id, updates);

    // Log timestamp if provided
    if (timestamp) {
      console.log(`Position ${position_id} updated at ${timestamp}`);
    }
  }

  /**
   * Handle price update message for live PnL calculation
   */
  handlePriceUpdate(data) {
    const { position_id, current_price, quantity, timestamp } = data;

    if (!position_id) {
      console.error('Price update missing position_id:', data);
      return;
    }

    if (current_price === undefined || current_price === null) {
      console.error('Price update missing current_price:', data);
      return;
    }

    const updates = { current_price };
    
    // Include quantity if provided
    if (quantity !== undefined) {
      updates.quantity = quantity;
    }

    console.log(`[WebSocket Handler] Processing price_update for position ${position_id}: current_price=${current_price}`);
    const result = db.updatePosition(position_id, updates);
    
    if (!result.success) {
      console.error(`[WebSocket Handler] FAILED to update position ${position_id}:`, result.error);
    } else {
      // Verify the update worked
      const updated = db.getOpenPositions().find(p => p.position_id === position_id);
      if (updated) {
        console.log(`[WebSocket Handler] ✅ Updated position ${position_id}: current_price=${updated.current_price}, unrealized_pnl=${updated.unrealized_pnl}`);
      } else {
        console.error(`[WebSocket Handler] ⚠️ Position ${position_id} not found after update`);
      }
    }

    // Log timestamp if provided
    if (timestamp) {
      console.log(`Position ${position_id} price updated to ${current_price} at ${timestamp}`);
    }
  }

  /**
   * Handle close position message
   */
  handleClosePosition(data) {
    const { 
      position_id, 
      close_price, 
      fees = 0,  // Default to 0 if not provided
      exit_fees = fees,  // Use fees if exit_fees not provided
      timestamp,
    } = data;

    // Ensure fees default to 0 if not present
    const exitFees = exit_fees !== undefined ? exit_fees : (fees !== undefined ? fees : 0);

    db.closePosition({
      position_id,
      close_price,
      fees: exitFees,
    });

    // Log timestamp if provided
    if (timestamp) {
      console.log(`Position ${position_id} closed at ${timestamp}`);
    }
  }

  /**
   * Get current connection state
   */
  isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN;
  }
}

// Export singleton instance
export default new WebSocketHandler();
