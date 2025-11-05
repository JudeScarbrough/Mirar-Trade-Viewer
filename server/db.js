import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync, existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '..', 'data', 'data.db');

// Ensure data directory exists
const dataDir = join(__dirname, '..', 'data');
if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

// Create database connection
const db = new Database(dbPath);

// Initialize schema
db.exec(`
  CREATE TABLE IF NOT EXISTS positions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position_id TEXT NOT NULL,
    asset TEXT NOT NULL,
    base TEXT NOT NULL,
    direction TEXT NOT NULL,
    category TEXT NOT NULL,
    entry_price REAL NOT NULL,
    close_price REAL,
    current_price REAL,
    quantity REAL NOT NULL,
    fees REAL NOT NULL DEFAULT 0,
    entry_fees REAL NOT NULL DEFAULT 0,
    exit_fees REAL NOT NULL DEFAULT 0,
    pnl REAL,
    unrealized_pnl REAL,
    is_open INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_position_id ON positions(position_id);
  CREATE INDEX IF NOT EXISTS idx_is_open ON positions(is_open);
  CREATE INDEX IF NOT EXISTS idx_category ON positions(category);
  CREATE INDEX IF NOT EXISTS idx_asset ON positions(asset);
`);

// Migrate existing data: add new columns if they don't exist
const addColumnIfNotExists = (columnName, definition) => {
  try {
    // Check if column exists by trying to select it
    db.prepare(`SELECT ${columnName} FROM positions LIMIT 1`).get();
  } catch (error) {
    // Column doesn't exist, add it
    try {
      db.exec(`ALTER TABLE positions ADD COLUMN ${columnName} ${definition}`);
      console.log(`Added column: ${columnName}`);
    } catch (addError) {
      console.error(`Error adding column ${columnName}:`, addError.message);
    }
  }
};

addColumnIfNotExists('entry_fees', 'REAL NOT NULL DEFAULT 0');
addColumnIfNotExists('exit_fees', 'REAL NOT NULL DEFAULT 0');
addColumnIfNotExists('current_price', 'REAL');
addColumnIfNotExists('unrealized_pnl', 'REAL');


/**
 * Calculate PnL based on position data (without fees)
 */
function calculatePnL(direction, entryPrice, currentOrClosePrice, quantity) {
  if (currentOrClosePrice === null || currentOrClosePrice === undefined || !entryPrice || !quantity) return null;
  
  if (direction === 'long') {
    return (currentOrClosePrice - entryPrice) * quantity;
  } else {
    // short position
    return (entryPrice - currentOrClosePrice) * quantity;
  }
}

/**
 * Calculate PnL with fees deducted
 */
function calculatePnLWithFees(direction, entryPrice, closePrice, quantity, totalFees = 0) {
  const grossPnL = calculatePnL(direction, entryPrice, closePrice, quantity);
  if (grossPnL === null) return null;
  return grossPnL - totalFees;
}

/**
 * Add a new position to the database
 */
export function addPosition(data) {
  const {
    position_id,
    asset,
    base,
    direction,
    category,
    entry_price,
    quantity,
    fees = 0,
  } = data;

  const stmt = db.prepare(`
    INSERT INTO positions (
      position_id, asset, base, direction, category,
      entry_price, current_price, quantity, fees, entry_fees, is_open, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))
  `);

  try {
    // Initialize current_price to entry_price so PnL can be calculated immediately
    // Unrealized PnL starts at -entry_fees (since current_price = entry_price, no profit yet)
    stmt.run(position_id, asset, base, direction, category, entry_price, entry_price, quantity, fees, fees);
    
    // Always calculate initial unrealized PnL (will be -entry_fees since no price movement yet)
    const initialUnrealizedPnL = -fees;
    const updateStmt = db.prepare('UPDATE positions SET unrealized_pnl = ? WHERE position_id = ?');
    updateStmt.run(initialUnrealizedPnL, position_id);
    
    return { success: true };
  } catch (error) {
    console.error('Error adding position:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Update an existing position
 */
export function updatePosition(positionId, updates) {
  const allowedFields = ['entry_price', 'close_price', 'quantity', 'fees', 'entry_fees', 'exit_fees', 'current_price'];
  const updateFields = [];
  const values = [];

  for (const [key, value] of Object.entries(updates)) {
    if (allowedFields.includes(key) && value !== undefined) {
      updateFields.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (updateFields.length === 0) {
    return { success: false, error: 'No valid fields to update' };
  }

  // Get current position data
  const position = db.prepare('SELECT * FROM positions WHERE position_id = ?').get(positionId);
  
  if (!position) {
    return { success: false, error: 'Position not found' };
  }

  // Recalculate PnL if close_price is being updated
  if (updates.close_price !== undefined) {
    const pnl = calculatePnL(position.direction, position.entry_price, updates.close_price, updates.quantity || position.quantity);
    if (pnl !== null) {
      updateFields.push('pnl = ?');
      values.push(pnl);
    }
  }

  // Calculate unrealized PnL if current_price is being updated and position is open
  if (updates.current_price !== undefined && position.is_open === 1) {
    const entryPrice = updates.entry_price !== undefined ? updates.entry_price : position.entry_price;
    const quantity = updates.quantity !== undefined ? updates.quantity : position.quantity;
    const grossUnrealizedPnL = calculatePnL(position.direction, entryPrice, updates.current_price, quantity);
    
    // Always calculate unrealized PnL (even if 0 or negative)
    // Subtract entry fees from unrealized PnL
    const entryFees = position.entry_fees || position.fees || 0;
    const unrealizedPnL = grossUnrealizedPnL !== null ? grossUnrealizedPnL - entryFees : -entryFees;
    updateFields.push('unrealized_pnl = ?');
    values.push(unrealizedPnL);
  }

  updateFields.push("updated_at = datetime('now')");
  values.push(positionId);

  const stmt = db.prepare(`
    UPDATE positions
    SET ${updateFields.join(', ')}
    WHERE position_id = ?
  `);

  try {
    stmt.run(...values);
    return { success: true };
  } catch (error) {
    console.error('Error updating position:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Close a position
 */
export function closePosition(data) {
  const { position_id, close_price, fees: additionalFees = 0 } = data;

  // Get current position
  const position = db.prepare('SELECT * FROM positions WHERE position_id = ?').get(position_id);

  if (!position) {
    return { success: false, error: 'Position not found' };
  }

  // Get entry fees (from when position was opened)
  const entryFees = position.entry_fees || position.fees || 0;
  const exitFees = additionalFees;
  const totalFees = entryFees + exitFees;

  // Calculate PnL (gross PnL minus total fees)
  const pnl = calculatePnLWithFees(position.direction, position.entry_price, close_price, position.quantity, totalFees);

  const stmt = db.prepare(`
    UPDATE positions
    SET close_price = ?,
        fees = ?,
        entry_fees = ?,
        exit_fees = ?,
        pnl = ?,
        is_open = 0,
        updated_at = datetime('now')
    WHERE position_id = ?
  `);

  try {
    stmt.run(close_price, totalFees, entryFees, exitFees, pnl, position_id);
    return { success: true };
  } catch (error) {
    console.error('Error closing position:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Get all open positions
 */
export function getOpenPositions(filters = {}) {
  try {
    // If we have multiple categories, query each separately and combine
    if (filters.category && Array.isArray(filters.category) && filters.category.length > 1) {
      const allResults = [];
      const seenIds = new Set();
      
      // Query each category separately
      for (const category of filters.category) {
        const categoryFilter = { ...filters, category: category };
        const results = getOpenPositionsSingle(categoryFilter);
        
        // Add results, avoiding duplicates
        for (const result of results) {
          if (!seenIds.has(result.id)) {
            seenIds.add(result.id);
            allResults.push(result);
          }
        }
      }
      
      // Sort by created_at DESC (most recent first)
      return allResults.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    
    // Single category or no category filter - use normal query
    return getOpenPositionsSingle(filters);
  } catch (error) {
    console.error('Error getting open positions:', error);
    return [];
  }
}

/**
 * Get open positions with a single filter set (helper function)
 */
function getOpenPositionsSingle(filters = {}) {
  let query = 'SELECT * FROM positions WHERE is_open = 1';
  const params = [];

  if (filters.category) {
    if (Array.isArray(filters.category) && filters.category.length > 0) {
      const placeholders = filters.category.map(() => '?').join(',');
      query += ` AND category IN (${placeholders})`;
      params.push(...filters.category);
    } else if (!Array.isArray(filters.category)) {
      query += ' AND category = ?';
      params.push(filters.category);
    }
  }

  if (filters.asset) {
    if (Array.isArray(filters.asset) && filters.asset.length > 0) {
      const placeholders = filters.asset.map(() => '?').join(',');
      query += ` AND asset IN (${placeholders})`;
      params.push(...filters.asset);
    } else if (!Array.isArray(filters.asset)) {
      query += ' AND asset = ?';
      params.push(filters.asset);
    }
  }

  if (filters.base) {
    if (Array.isArray(filters.base) && filters.base.length > 0) {
      const placeholders = filters.base.map(() => '?').join(',');
      query += ` AND base IN (${placeholders})`;
      params.push(...filters.base);
    } else if (!Array.isArray(filters.base)) {
      query += ' AND base = ?';
      params.push(filters.base);
    }
  }

  if (filters.direction) {
    if (Array.isArray(filters.direction) && filters.direction.length > 0) {
      const placeholders = filters.direction.map(() => '?').join(',');
      query += ` AND direction IN (${placeholders})`;
      params.push(...filters.direction);
    } else if (!Array.isArray(filters.direction)) {
      query += ' AND direction = ?';
      params.push(filters.direction);
    }
  }

  query += ' ORDER BY created_at DESC';

  try {
    const stmt = db.prepare(query);
    return stmt.all(...params);
  } catch (error) {
    console.error('Error getting open positions:', error);
    return [];
  }
}

/**
 * Get all closed positions
 */
export function getClosedPositions(filters = {}) {
  try {
    // If we have multiple categories, query each separately and combine
    if (filters.category && Array.isArray(filters.category) && filters.category.length > 1) {
      const allResults = [];
      const seenIds = new Set();
      
      // Query each category separately
      for (const category of filters.category) {
        const categoryFilter = { ...filters, category: category };
        const results = getClosedPositionsSingle(categoryFilter);
        
        // Add results, avoiding duplicates
        for (const result of results) {
          if (!seenIds.has(result.id)) {
            seenIds.add(result.id);
            allResults.push(result);
          }
        }
      }
      
      // Sort by updated_at DESC (most recent first)
      return allResults.sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at));
    }
    
    // Single category or no category filter - use normal query
    return getClosedPositionsSingle(filters);
  } catch (error) {
    console.error('Error getting closed positions:', error);
    return [];
  }
}

/**
 * Get closed positions with a single filter set (helper function)
 */
function getClosedPositionsSingle(filters = {}) {
  let query = 'SELECT * FROM positions WHERE is_open = 0';
  const params = [];

  if (filters.category) {
    if (Array.isArray(filters.category) && filters.category.length > 0) {
      const placeholders = filters.category.map(() => '?').join(',');
      query += ` AND category IN (${placeholders})`;
      params.push(...filters.category);
    } else if (!Array.isArray(filters.category)) {
      query += ' AND category = ?';
      params.push(filters.category);
    }
  }

  if (filters.asset) {
    if (Array.isArray(filters.asset) && filters.asset.length > 0) {
      const placeholders = filters.asset.map(() => '?').join(',');
      query += ` AND asset IN (${placeholders})`;
      params.push(...filters.asset);
    } else if (!Array.isArray(filters.asset)) {
      query += ' AND asset = ?';
      params.push(filters.asset);
    }
  }

  if (filters.base) {
    if (Array.isArray(filters.base) && filters.base.length > 0) {
      const placeholders = filters.base.map(() => '?').join(',');
      query += ` AND base IN (${placeholders})`;
      params.push(...filters.base);
    } else if (!Array.isArray(filters.base)) {
      query += ' AND base = ?';
      params.push(filters.base);
    }
  }

  if (filters.direction) {
    if (Array.isArray(filters.direction) && filters.direction.length > 0) {
      const placeholders = filters.direction.map(() => '?').join(',');
      query += ` AND direction IN (${placeholders})`;
      params.push(...filters.direction);
    } else if (!Array.isArray(filters.direction)) {
      query += ' AND direction = ?';
      params.push(filters.direction);
    }
  }

  query += ' ORDER BY updated_at DESC';

  try {
    const stmt = db.prepare(query);
    return stmt.all(...params);
  } catch (error) {
    console.error('Error getting closed positions:', error);
    return [];
  }
}

/**
 * Get all unique filter values for dropdowns
 */
export function getFilterOptions() {
  try {
    const categories = db.prepare('SELECT DISTINCT category FROM positions').all().map(r => r.category);
    const assets = db.prepare('SELECT DISTINCT asset FROM positions').all().map(r => r.asset);
    const bases = db.prepare('SELECT DISTINCT base FROM positions').all().map(r => r.base);
    const directions = db.prepare('SELECT DISTINCT direction FROM positions').all().map(r => r.direction);

    return {
      categories: categories.filter(Boolean),
      assets: assets.filter(Boolean),
      bases: bases.filter(Boolean),
      directions: directions.filter(Boolean),
    };
  } catch (error) {
    console.error('Error getting filter options:', error);
    return { categories: [], assets: [], bases: [], directions: [] };
  }
}

/**
 * Reset database (for testing)
 */
export function resetDatabase() {
  try {
    db.exec('DELETE FROM positions');
    return { success: true };
  } catch (error) {
    console.error('Error resetting database:', error);
    return { success: false, error: error.message };
  }
}

export default db;
