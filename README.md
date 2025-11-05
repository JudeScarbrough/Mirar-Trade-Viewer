# Mirar - Real-Time Trading Position Viewer

<div align="center">

![Mirar Logo](https://img.shields.io/badge/Mirar-Trade%20Viewer-7877c6?style=for-the-badge&logo=chart-line&logoColor=white)

**A professional, full-stack application for real-time monitoring and analysis of trading positions**

[Features](#-features) • [Quick Start](#-quick-start) • [Documentation](#-documentation) • [API Reference](#-api-reference)

</div>

---

## 📋 Overview

**Mirar** is a modern, real-time trading position dashboard built with React, Express, and WebSocket technology. It provides traders and analysts with a comprehensive view of their open and closed positions, featuring live price updates, advanced filtering, and detailed profit/loss calculations.

### Key Highlights

- 🔄 **Real-Time Updates**: WebSocket integration for instant position updates and live PnL calculations
- 📊 **Advanced Filtering**: Multi-select filters with dropdown interface for categories, assets, bases, and directions
- 💹 **Live PnL Tracking**: Real-time unrealized profit/loss calculations for open positions
- 🎨 **Modern UI**: Beautiful, responsive design with intuitive user experience
- 🗄️ **Persistent Storage**: SQLite database for reliable data persistence
- 🔌 **Flexible Integration**: Connect to any WebSocket trading data source

---

## ✨ Features

### Core Functionality

- **Real-Time Position Monitoring**
  - Live updates via WebSocket connections
  - Automatic position tracking and database persistence
  - Support for open and closed positions

- **Advanced Filtering System**
  - Multi-select dropdown filters for:
    - Category (crypto, forex, stocks, etc.)
    - Asset (BTC, ETH, EUR, etc.)
    - Base currency (USDT, USD, etc.)
    - Direction (long/short)
  - Client-side filtering for instant results
  - Visual indicators showing active filter counts

- **Live PnL Calculation**
  - Real-time unrealized PnL for open positions
  - Automatic updates on price changes
  - Color-coded profit/loss indicators
  - Support for both long and short positions

- **Position Management**
  - Detailed position cards with all relevant metrics
  - Entry/exit price tracking
  - Fee tracking (entry and exit fees)
  - Duration calculations
  - Price change percentages

- **User Interface**
  - Responsive design for desktop and mobile
  - Dark theme with gradient accents
  - Smooth animations and transitions
  - Independent scrolling panels
  - Professional header with connection controls

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v18 or higher)
- **Python** (v3.8 or higher) - for mock WebSocket server
- **npm** or **yarn**

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/JudeScarbrough/Mirar-Trade-Viewer.git
   cd Mirar-Trade-Viewer
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   ```

3. **Install Python dependencies** (optional, for mock server)
   ```bash
   pip install -r python/requirements.txt
   ```

### Running the Application

1. **Start the main application**
   ```bash
   npm run dev
   ```
   This starts the Express backend and Vite dev server on `http://localhost:5173`

2. **Start the mock WebSocket server** (optional, for testing)
   ```bash
   python python/mock_trades.py
   ```
   This starts a WebSocket server at `ws://localhost:8765` that simulates trading updates

3. **Open your browser**
   Navigate to `http://localhost:5173` and start monitoring positions!

---

## 🏗️ Architecture

### Technology Stack

**Frontend:**
- React 18 - UI framework
- Vite - Build tool and dev server
- Modern CSS with custom styling

**Backend:**
- Express.js - REST API server
- Better-SQLite3 - High-performance SQLite database
- WebSocket (ws) - WebSocket client for real-time data

**Database:**
- SQLite - Lightweight, file-based database
- Automatic schema migrations
- Optimized queries with indexes

### System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Web Browser (React)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Open         │  │ Closed       │  │ Filters      │  │
│  │ Positions    │  │ Positions    │  │ & Controls   │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└───────────────────────┬─────────────────────────────────┘
                        │ HTTP/REST API
┌───────────────────────▼─────────────────────────────────┐
│              Express Server (Node.js)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ API Routes   │  │ WebSocket    │  │ Database     │  │
│  │              │  │ Handler      │  │ Manager      │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└───────────────────────┬─────────────────────────────────┘
                        │ WebSocket
┌───────────────────────▼─────────────────────────────────┐
│         External Trading Data Source (WebSocket)         │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

1. **WebSocket Connection**: Client connects to external WebSocket server
2. **Message Reception**: Backend receives position updates (open, update, close, price_update)
3. **Database Storage**: Positions are stored in SQLite with proper indexing
4. **API Requests**: Frontend polls API endpoints for position data
5. **Real-Time Updates**: WebSocket messages trigger immediate UI refreshes
6. **Client-Side Filtering**: Filters are applied in the browser for instant results

---

## 📚 Documentation

### Project Structure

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

### Component Architecture

- **App.jsx**: Main application container, manages WebSocket connection state
- **Header**: Navigation and connection controls
- **OpenPositions**: Displays and filters open trading positions
- **ClosedPositions**: Displays and filters closed trading positions
- **Filters**: Multi-select dropdown filtering system
- **WebSocketControls**: Connection management UI
- **DatabaseControls**: Database management UI

---

## 🔌 API Reference

### REST Endpoints

#### Get Open Positions
```http
GET /api/positions/open
```

**Query Parameters:**
- `category` (array): Filter by categories
- `asset` (array): Filter by assets
- `base` (array): Filter by base currencies
- `direction` (array): Filter by directions (long/short)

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
GET /api/positions/closed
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

---

## 📡 WebSocket Protocol

### Message Types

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
- **timestamp**: ISO 8601 timestamp (UTC)
- **position_id**: Unique identifier for the position
- **fees**: Optional field, defaults to 0 if not provided
- **entry_fees/exit_fees**: Optional specific fee fields

---

## 💻 Development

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

The application uses SQLite with the following schema:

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

### Environment Variables

Currently, the application uses default ports:
- **Frontend/Backend**: `5173`
- **Mock WebSocket Server**: `8765`

To change these, modify:
- `server/server.js` - Backend port
- `python/mock_trades.py` - WebSocket server port

---

## 🎯 Usage Guide

### Connecting to a WebSocket Server

1. Click the **WebSocket** button in the header
2. Enter your WebSocket URL (e.g., `ws://localhost:8765`)
3. Click **Connect**
4. Monitor the connection status indicator

### Filtering Positions

1. Use the **Category**, **Asset**, **Base**, or **Direction** dropdowns
2. Select multiple options using checkboxes
3. Filters are applied instantly (client-side)
4. Click **Clear** in any dropdown to remove filters

### Viewing Position Details

Each position card displays:
- **Asset/Base**: Trading pair (e.g., BTC/USDT)
- **Direction**: Long (green) or Short (red) badge
- **PnL**: Real-time profit/loss (open positions) or final PnL (closed positions)
- **Entry Price**: Initial entry price
- **Current/Close Price**: Current market price or closing price
- **Quantity**: Position size
- **Fees**: Entry and exit fees
- **Duration**: Time in position (closed positions)
- **Timestamps**: Entry and exit times

### Managing the Database

1. Click the **Database** button in the header
2. Click **Clear Database** to remove all positions
3. Confirm the action in the popup dialog

---

## 🧪 Testing with Mock Data

The included Python mock server simulates realistic trading scenarios:

```bash
python python/mock_trades.py
```

Features:
- Random position creation (open messages)
- Live price updates (price_update messages)
- Position updates (quantity changes)
- Position closures (close messages)
- Multiple asset categories (crypto, forex, stocks)
- Realistic price variations

---

## 🔧 Configuration

### Customizing Filter Options

Filter options are automatically generated from existing positions in the database. To add new categories/assets, simply ensure they are included in WebSocket messages.

### Styling

The application uses CSS modules and custom styling. Key style files:
- `src/styles/app.css` - Global application styles
- `src/components/Positions.css` - Position card styles
- `src/components/Filters.css` - Filter dropdown styles
- `src/components/Header.css` - Header and controls styles

### Database Location

The SQLite database is stored at `data/data.db`. To reset:
- Delete the file and restart the application, or
- Use the "Clear Database" button in the UI

---

## 🐛 Troubleshooting

### Common Issues

**Port already in use**
- Change the port in `server/server.js` (default: 5173)
- Or kill the process using the port

**WebSocket connection fails**
- Verify the WebSocket server is running
- Check the URL format (must start with `ws://` or `wss://`)
- Check firewall settings

**Database errors**
- Delete `data/data.db` and restart
- Check file permissions on the `data/` directory

**Python mock server not starting**
- Ensure Python 3.8+ is installed
- Install dependencies: `pip install -r python/requirements.txt`
- Check if port 8765 is available

**No positions showing**
- Verify WebSocket connection is established
- Check browser console for errors
- Ensure WebSocket server is sending valid messages

---

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📞 Support

For issues, questions, or contributions:
- Open an issue on [GitHub](https://github.com/JudeScarbrough/Mirar-Trade-Viewer/issues)
- Check the documentation above
- Review the code comments for implementation details

---

## 🙏 Acknowledgments

- Built with [React](https://reactjs.org/)
- Powered by [Vite](https://vitejs.dev/)
- Backend with [Express](https://expressjs.com/)
- Database with [SQLite](https://www.sqlite.org/)

---

<div align="center">

**Made with ❤️ for traders and analysts**

[⭐ Star this repo](https://github.com/JudeScarbrough/Mirar-Trade-Viewer) if you find it useful!

</div>
