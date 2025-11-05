import express from 'express';
import { createServer as createViteServer } from 'vite';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import * as db from './db.js';
import websocketHandler from './websocketHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = 5173;

// Middleware
app.use(express.json());

// Helper function to parse query parameters with array support
const parseQueryParams = (req) => {
  const params = {};
  // Get the raw URL - use originalUrl first, then fall back to url
  // originalUrl includes the full path with query string before any Express processing
  let fullUrl = req.originalUrl || req.url;
  
  // If originalUrl doesn't have query, try getting it from the request
  if (!fullUrl.includes('?') && req.url && req.url.includes('?')) {
    fullUrl = req.url;
  }
  
  const queryString = fullUrl.split('?')[1] || '';
  
  if (!queryString) return params;
  
  // Parse query string manually to handle arrays
  const pairs = queryString.split('&');
  pairs.forEach(pair => {
    if (!pair) return;
    const equalIndex = pair.indexOf('=');
    if (equalIndex === -1) return;
    
    const key = decodeURIComponent(pair.substring(0, equalIndex));
    const value = decodeURIComponent(pair.substring(equalIndex + 1));
    
    if (key) {
      if (params[key]) {
        // If key already exists, convert to array
        if (!Array.isArray(params[key])) {
          params[key] = [params[key]];
        }
        params[key].push(value);
      } else {
        params[key] = value;
      }
    }
  });
  
  return params;
};

// API Routes

/**
 * Get all open positions
 */
app.get('/api/positions/open', (req, res) => {
  try {
    // Always use custom parser to handle multiple query params with same key
    const queryParams = parseQueryParams(req);
    
    const parseQueryArray = (query, key) => {
      if (!query[key]) return undefined;
      const value = query[key];
      if (Array.isArray(value)) {
        return value.length > 0 ? value : undefined;
      }
      return value ? [value] : undefined;
    };

    const filters = {};
    
    const category = parseQueryArray(queryParams, 'category');
    if (category) filters.category = category;

    const asset = parseQueryArray(queryParams, 'asset');
    if (asset) filters.asset = asset;

    const base = parseQueryArray(queryParams, 'base');
    if (base) filters.base = base;

    const direction = parseQueryArray(queryParams, 'direction');
    if (direction) filters.direction = direction;

    const positions = db.getOpenPositions(filters);
    res.json(positions);
  } catch (error) {
    console.error('Error fetching open positions:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get all closed positions
 */
app.get('/api/positions/closed', (req, res) => {
  try {
    // Always use custom parser to handle multiple query params with same key
    const queryParams = parseQueryParams(req);
    
    const parseQueryArray = (query, key) => {
      if (!query[key]) return undefined;
      const value = query[key];
      if (Array.isArray(value)) {
        return value.length > 0 ? value : undefined;
      }
      return value ? [value] : undefined;
    };

    const filters = {};
    
    const category = parseQueryArray(queryParams, 'category');
    if (category) filters.category = category;

    const asset = parseQueryArray(queryParams, 'asset');
    if (asset) filters.asset = asset;

    const base = parseQueryArray(queryParams, 'base');
    if (base) filters.base = base;

    const direction = parseQueryArray(queryParams, 'direction');
    if (direction) filters.direction = direction;

    const positions = db.getClosedPositions(filters);
    res.json(positions);
  } catch (error) {
    console.error('Error fetching closed positions:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Advanced filtering endpoint (optional)
 */
app.post('/api/positions/filter', (req, res) => {
  try {
    const { isOpen, filters = {} } = req.body;

    let positions;
    if (isOpen) {
      positions = db.getOpenPositions(filters);
    } else {
      positions = db.getClosedPositions(filters);
    }

    res.json(positions);
  } catch (error) {
    console.error('Error filtering positions:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Get filter options
 */
app.get('/api/filters', (req, res) => {
  try {
    const options = db.getFilterOptions();
    res.json(options);
  } catch (error) {
    console.error('Error fetching filter options:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * Reset database (for testing)
 */
app.post('/api/reset', (req, res) => {
  try {
    const result = db.resetDatabase();
    if (result.success) {
      res.json({ message: 'Database reset successfully' });
    } else {
      res.status(500).json({ error: result.error });
    }
  } catch (error) {
    console.error('Error resetting database:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * WebSocket connection control
 */
app.post('/api/websocket/connect', (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'WebSocket URL is required' });
    }

    websocketHandler.connect(url);
    res.json({ message: 'Connection initiated' });
  } catch (error) {
    console.error('Error connecting WebSocket:', error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/websocket/disconnect', (req, res) => {
  try {
    websocketHandler.disconnect();
    res.json({ message: 'Disconnected' });
  } catch (error) {
    console.error('Error disconnecting WebSocket:', error);
    res.status(500).json({ error: error.message });
  }
});

// Create Vite server in middleware mode
async function createServer() {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
    root: join(__dirname, '..'),
  });

  // Use Vite's middleware to handle all non-API requests
  // API routes are defined above, so they'll be matched first
  app.use(vite.middlewares);

  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
  });
}

createServer().catch(console.error);
