# Quick Start Guide

## 1. Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Install Python dependencies (for mock WebSocket server)
pip install -r python/requirements.txt
# OR
pip install websockets
```

## 2. Start the Application

```bash
npm run dev
```

This starts the Express + Vite server on `http://localhost:5173`

## 3. Start the Mock WebSocket Server (Optional)

In a separate terminal:

```bash
python python/mock_trades.py
```

This starts a WebSocket server at `ws://localhost:8765`

## 4. Use the Application

1. Open your browser to `http://localhost:5173`
2. Enter the WebSocket URL (e.g., `ws://localhost:8765`)
3. Click "Connect"
4. Watch positions stream in real-time!

## Troubleshooting

- **Port 5173 already in use**: Change the PORT in `server/server.js`
- **Port 8765 already in use**: Change the PORT in `python/mock_trades.py`
- **Database errors**: Delete `data/data.db` and restart the app
- **Python not found**: Make sure Python 3 is installed and in your PATH
