# Mirar - Real-Time Trading Position Viewer

A professional, full-stack application for real-time monitoring and analysis of trading positions. Built with React, Express, and WebSocket technology to provide traders and analysts with comprehensive position tracking, live price updates, and advanced filtering capabilities.

## Features

### Real-Time Position Monitoring
- Live WebSocket integration for instant position updates
- Automatic position tracking and database persistence
- Support for both open and closed positions
- Real-time unrealized PnL calculations for open positions

### Advanced Filtering System
- Multi-select dropdown filters for categories, assets, base currencies, and directions
- Client-side filtering for instant results
- Visual indicators showing active filter counts
- Dynamic filter options based on available data

### Position Management
- Detailed position cards with comprehensive metrics
- Entry and exit price tracking
- Separate entry and exit fee tracking
- Duration calculations for closed positions
- Price change percentages with color-coded indicators
- Support for both long and short positions

### User Interface
- Responsive design optimized for desktop and mobile
- Modern dark theme with gradient accents
- Independent scrolling panels for open and closed positions
- Professional header with connection and database controls
- Smooth animations and transitions

## Quick Start

### Prerequisites
- Node.js (v18 or higher)
- Python (v3.8 or higher) - for mock WebSocket server
- npm or yarn

### Installation

1. Clone the repository
   ```bash
   git clone https://github.com/JudeScarbrough/Mirar-Trade-Viewer.git
   cd Mirar-Trade-Viewer
   ```

2. Install Node.js dependencies
   ```bash
   npm install
   ```

3. Install Python dependencies (optional, for mock server)
   ```bash
   pip install -r python/requirements.txt
   ```

### Running the Application

1. Start the main application
   ```bash
   npm run dev
   ```
   This starts the Express backend and Vite dev server on `http://localhost:5173`

2. Start the mock WebSocket server (optional, for testing)
   ```bash
   python python/mock_trades.py
   ```
   This starts a WebSocket server at `ws://localhost:8765` that simulates trading updates

3. Open your browser to `http://localhost:5173` and start monitoring positions

## Architecture

### Technology Stack

**Frontend:**
- React 18 - Modern UI framework
- Vite - Fast build tool and development server
- Custom CSS with modern styling

**Backend:**
- Express.js - REST API server
- Better-SQLite3 - High-performance SQLite database driver
- WebSocket (ws) - WebSocket client for real-time data

**Database:**
- SQLite - Lightweight, file-based database
- Automatic schema migrations
- Optimized queries with indexes

### System Architecture

The application follows a client-server architecture with WebSocket integration:

- **Frontend (React)**: Displays positions, handles filtering, and manages WebSocket connections
- **Backend (Express)**: Provides REST API endpoints and manages WebSocket connections to external data sources
- **Database (SQLite)**: Persists position data with automatic schema management
- **WebSocket**: Real-time bidirectional communication with trading data sources

### Data Flow

1. WebSocket Connection: Client connects to external WebSocket server
2. Message Reception: Backend receives position updates (open, price_update, update, close)
3. Database Storage: Positions are stored in SQLite with proper indexing
4. API Requests: Frontend polls API endpoints for position data
5. Real-Time Updates: WebSocket messages trigger immediate UI refreshes
6. Client-Side Filtering: Filters are applied in the browser for instant results

## Project Structure

```
mirar/
├── server/                 # Backend server code
│   ├── server.js          # Express server with API routes
│   ├── db.js              # SQLite database operations
│   └── websocketHandler.js # WebSocket client management
├── src/                    # Frontend React application
│   ├── components/        # React components
│   │   ├── OpenPositions.jsx
│   │   ├── ClosedPositions.jsx
│   │   ├── Filters.jsx
│   │   ├── Header.jsx
│   │   ├── WebSocketControls.jsx
│   │   └── DatabaseControls.jsx
│   ├── hooks/             # Custom React hooks
│   │   └── useWebSocket.js
│   ├── styles/            # Global styles
│   ├── App.jsx            # Main application component
│   └── main.jsx           # Application entry point
├── python/                 # Python utilities
│   ├── mock_trades.py     # Mock WebSocket server
│   └── requirements.txt  # Python dependencies
├── data/                  # Database storage
│   └── data.db           # SQLite database (auto-generated)
├── package.json          # Node.js dependencies
├── vite.config.js        # Vite configuration
└── README.md             # This file
```

## API Reference

### REST Endpoints

#### Get Open Positions
```http
GET /api/positions/open?category=forex&category=crypto&asset=BTC
```

**Query Parameters:**
- `category` (array): Filter by categories (e.g., crypto, forex, stocks)
- `asset` (array): Filter by assets (e.g., BTC, ETH, EUR)
- `base` (array): Filter by base currencies (e.g., USDT, USD)
- `direction` (array): Filter by directions (long, short)

**Response:**
```json
[
  {
    "id": 1,
    "position_id": "BTC1234567890",
    "asset": "BTC",
    "base": "USDT",
    "direction": "long",
    "category": "crypto",
    "entry_price": 50000.00,
    "current_price": 51000.00,
    "quantity": 0.5,
    "entry_fees": 5.00,
    "is_open": 1,
    "created_at": "2024-01-15 10:30:00",
    "updated_at": "2024-01-15 10:35:00"
  }
]
```

#### Get Closed Positions
```http
GET /api/positions/closed?category=crypto&direction=long
```

**Query Parameters:** Same as open positions

**Response:**
```json
[
  {
    "id": 2,
    "position_id": "ETH1234567890",
    "asset": "ETH",
    "base": "USDT",
    "direction": "short",
    "category": "crypto",
    "entry_price": 3000.00,
    "close_price": 2900.00,
    "quantity": 1.0,
    "entry_fees": 3.00,
    "exit_fees": 2.00,
    "pnl": 100.00,
    "is_open": 0,
    "created_at": "2024-01-15 09:00:00",
    "updated_at": "2024-01-15 10:00:00"
  }
]
```

#### Reset Database
```http
POST /api/reset
```

**Response:**
```json
{
  "message": "Database reset successfully"
}
```

#### WebSocket Connection Control
```http
POST /api/websocket/connect
Content-Type: application/json

{
  "url": "ws://localhost:8765"
}
```

```http
POST /api/websocket/disconnect
```

## WebSocket Protocol

### Message Types

The application expects WebSocket messages in JSON format with the following structure:

#### Open Position
```json
{
  "type": "open",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "position_id": "BTC1234567890",
  "asset": "BTC",
  "base": "USDT",
  "direction": "long",
  "category": "crypto",
  "entry_price": 50000.00,
  "quantity": 0.5,
  "fees": 5.00
}
```

#### Price Update
```json
{
  "type": "price_update",
  "timestamp": "2024-01-15T10:35:00.000Z",
  "position_id": "BTC1234567890",
  "current_price": 51000.00,
  "quantity": 0.5
}
```

#### Update Position
```json
{
  "type": "update",
  "timestamp": "2024-01-15T10:40:00.000Z",
  "position_id": "BTC1234567890",
  "quantity": 0.6
}
```

#### Close Position
```json
{
  "type": "close",
  "timestamp": "2024-01-15T11:00:00.000Z",
  "position_id": "BTC1234567890",
  "close_price": 52000.00,
  "fees": 3.00
}
```

### Message Field Details

- **type**: Message type (`open`, `price_update`, `update`, `close`)
- **timestamp**: ISO 8601 timestamp (UTC) - optional but recommended
- **position_id**: Unique identifier for the position
- **fees**: Optional field, defaults to 0 if not provided
- **entry_fees/exit_fees**: Optional specific fee fields

## Usage Guide

### Connecting to a WebSocket Server

1. Click the **WebSocket** button in the header
2. Enter your WebSocket URL (e.g., `ws://localhost:8765`)
3. Click **Connect** and monitor the connection status indicator
4. The application will automatically handle reconnection attempts on failure

### Filtering Positions

1. Use the dropdown filters for **Category**, **Asset**, **Base**, or **Direction**
2. Select multiple options using checkboxes
3. Filters are applied instantly using client-side filtering
4. Click **Clear** in any dropdown to remove that filter type
5. Filter options are dynamically generated based on available positions

### Viewing Position Details

Each position card displays:
- **Trading Pair**: Asset and base currency (e.g., BTC/USDT)
- **Direction Badge**: Long (green) or Short (red) indicator
- **PnL**: Real-time unrealized profit/loss for open positions, final PnL for closed
- **Entry Price**: Initial entry price
- **Current/Close Price**: Current market price (open) or closing price (closed)
- **Quantity**: Position size
- **Fees**: Entry and exit fees displayed separately
- **Duration**: Time in position for closed positions
- **Timestamps**: Entry and exit times

### Managing the Database

1. Click the **Database** button in the header
2. Click **Clear Database** to remove all positions
3. Confirm the action in the popup dialog
4. The interface will refresh automatically after clearing

## Development

### Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Start production server
npm start
```

### Database Schema

```sql
CREATE TABLE positions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  position_id TEXT NOT NULL,
  asset TEXT NOT NULL,
  base TEXT NOT NULL,
  direction TEXT NOT NULL,
  category TEXT NOT NULL,
  entry_price REAL NOT NULL,
  current_price REAL,
  close_price REAL,
  quantity REAL NOT NULL,
  fees REAL NOT NULL DEFAULT 0,
  entry_fees REAL NOT NULL DEFAULT 0,
  exit_fees REAL NOT NULL DEFAULT 0,
  pnl REAL,
  is_open INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

### Configuration

**Default Ports:**
- Frontend/Backend: `5173`
- Mock WebSocket Server: `8765`

To change these, modify:
- `server/server.js` - Backend port
- `python/mock_trades.py` - WebSocket server port

**Database Location:**
- SQLite database: `data/data.db`
- Automatically created on first run
- Can be reset via UI or by deleting the file

## Testing with Mock Data

The included Python mock server simulates realistic trading scenarios:

```bash
python python/mock_trades.py
```

Features:
- Random position creation (open messages)
- Live price updates (price_update messages) with ±10% variation
- Position updates (quantity changes)
- Position closures (close messages)
- Multiple asset categories (crypto, forex, stocks)
- Realistic price variations and timing

## Troubleshooting

### Port Already in Use
- Change the port in `server/server.js` (default: 5173)
- Or kill the process using the port

### WebSocket Connection Fails
- Verify the WebSocket server is running
- Check the URL format (must start with `ws://` or `wss://`)
- Check firewall settings
- Review browser console for connection errors

### Database Errors
- Delete `data/data.db` and restart the application
- Check file permissions on the `data/` directory
- Ensure SQLite is properly installed

### Python Mock Server Not Starting
- Ensure Python 3.8+ is installed: `python --version`
- Install dependencies: `pip install -r python/requirements.txt`
- Check if port 8765 is available
- Verify Python is in your system PATH

### No Positions Showing
- Verify WebSocket connection is established (check header indicator)
- Check browser console for errors
- Ensure WebSocket server is sending valid messages
- Verify database contains data: check `data/data.db`

## License

This project is licensed under the MIT License.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## Support

For issues, questions, or contributions:
- Open an issue on [GitHub](https://github.com/JudeScarbrough/Mirar-Trade-Viewer/issues)
- Review the documentation above
- Check code comments for implementation details

---

Built with React, Express, and WebSocket technology.
