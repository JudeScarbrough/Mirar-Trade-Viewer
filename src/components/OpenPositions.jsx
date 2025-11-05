import { useState, useEffect } from 'react';
import Filters from './Filters';
import './Positions.css';

export default function OpenPositions({ refreshTrigger }) {
  const [allPositions, setAllPositions] = useState([]);
  const [filters, setFilters] = useState({
    category: null,
    asset: null,
    base: null,
    direction: null,
  });

  const fetchAllPositions = async () => {
    try {
      const response = await fetch('/api/positions/open');
      const data = await response.json();
      
      // Log fetched data for debugging
      if (data.length > 0) {
        console.log('[OpenPositions] Fetched', data.length, 'positions');
        data.forEach(p => {
          const calculatedPnL = (() => {
            const currentPrice = p.current_price || p.entry_price;
            let grossPnL;
            if (p.direction === 'long') {
              grossPnL = (currentPrice - p.entry_price) * p.quantity;
            } else {
              grossPnL = (p.entry_price - currentPrice) * p.quantity;
            }
            return grossPnL - (p.entry_fees || p.fees || 0);
          })();
          console.log(`  [${p.position_id}] entry=${p.entry_price}, current=${p.current_price}, qty=${p.quantity}, pnl=${calculatedPnL.toFixed(2)}`);
        });
      }
      
      setAllPositions(data);
    } catch (error) {
      console.error('[OpenPositions] Error fetching positions:', error);
    }
  };

  // Filter positions client-side based on selected filters
  const filterPositions = (allPos, filters) => {
    return allPos.filter(position => {
      // Category filter: match if no filter OR position category is in selected categories
      if (filters.category && filters.category.length > 0) {
        if (!filters.category.includes(position.category)) {
          return false;
        }
      }

      // Asset filter: match if no filter OR position asset is in selected assets
      if (filters.asset && filters.asset.length > 0) {
        if (!filters.asset.includes(position.asset)) {
          return false;
        }
      }

      // Base filter: match if no filter OR position base is in selected bases
      if (filters.base && filters.base.length > 0) {
        if (!filters.base.includes(position.base)) {
          return false;
        }
      }

      // Direction filter: match if no filter OR position direction is in selected directions
      if (filters.direction && filters.direction.length > 0) {
        if (!filters.direction.includes(position.direction)) {
          return false;
        }
      }

      return true;
    }).sort((a, b) => new Date(b.created_at) - new Date(a.created_at)); // Sort by created time, most recent first
  };

  // Generate filter options from all positions data (unfiltered)
  const generateFilterOptions = (positionsData) => {
    const categories = [...new Set(positionsData.map(p => p.category).filter(Boolean))].sort();
    const assets = [...new Set(positionsData.map(p => p.asset).filter(Boolean))].sort();
    const bases = [...new Set(positionsData.map(p => p.base).filter(Boolean))].sort();
    const directions = [...new Set(positionsData.map(p => p.direction).filter(Boolean))].sort();

    return {
      categories,
      assets,
      bases,
      directions,
    };
  };

  useEffect(() => {
    console.log('[OpenPositions] Refresh triggered, fetching positions...');
    fetchAllPositions();

    // Poll for updates every 2 seconds
    const interval = setInterval(() => {
      fetchAllPositions();
    }, 2000);
    return () => clearInterval(interval);
  }, [refreshTrigger]);

  // Generate filter options from all positions (unfiltered)
  const filterOptions = generateFilterOptions(allPositions);

  // Filter positions client-side
  const filteredPositions = filterPositions(allPositions, filters);

  const handleFilterChange = (type, value) => {
    setFilters((prev) => ({ ...prev, [type]: value }));
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 8,
    }).format(price);
  };

  const formatDuration = (startTime, endTime) => {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const ms = end - start;
    
    if (ms < 1000) return `${ms}ms`;
    
    const seconds = Math.floor(ms / 1000);
    if (seconds < 60) return `${seconds}s`;
    
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes < 60) {
      if (remainingSeconds === 0) return `${minutes}m`;
      return `${minutes}m ${remainingSeconds}s`;
    }
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (remainingMinutes === 0) return `${hours}h`;
    return `${hours}h ${remainingMinutes}m`;
  };

  // Calculate unrealized PnL: (current_price - entry_price) * quantity - entry_fees
  // For long: (current_price - entry_price) * quantity - entry_fees
  // For short: (entry_price - current_price) * quantity - entry_fees
  const getUnrealizedPnL = (position) => {
    if (!position || !position.entry_price || !position.quantity) {
      return 0;
    }
    
    // Use current_price from price_update, fallback to entry_price if not set
    const currentPrice = position.current_price !== null && position.current_price !== undefined 
      ? position.current_price 
      : position.entry_price;
    
    // Calculate gross PnL based on direction
    let grossPnL;
    if (position.direction === 'long') {
      // Long: profit when current_price > entry_price
      grossPnL = (currentPrice - position.entry_price) * position.quantity;
    } else {
      // Short: profit when current_price < entry_price
      grossPnL = (position.entry_price - currentPrice) * position.quantity;
    }
    
    // Subtract entry fees
    const entryFees = position.entry_fees || position.fees || 0;
    const netPnL = grossPnL - entryFees;
    
    return netPnL;
  };

  return (
    <div className="positions-panel open-positions">
      <div className="panel-header">
        <h2>Open Positions</h2>
        <span className="count-badge">{filteredPositions.length}</span>
      </div>
      <Filters
        filters={filters}
        onFilterChange={handleFilterChange}
        filterOptions={filterOptions}
      />
      <div className="positions-grid">
        {filteredPositions.length === 0 ? (
          <div className="empty-state">No open positions</div>
        ) : (
          filteredPositions.map((position) => (
            <div key={position.id} className="position-card open-card">
              <div className="card-header">
                <div className="card-title-section">
                  <div className="card-title-left">
                    <h3 className="card-title">
                      {position.asset}
                      <span className="card-base"> / {position.base}</span>
                    </h3>
                  </div>
                  <div className={`pnl-inline ${getUnrealizedPnL(position) >= 0 ? 'profit' : 'loss'}`}>
                    <span className="pnl-label">PnL</span>
                    <span className="pnl-value">
                      {formatPrice(getUnrealizedPnL(position))} {position.base}
                    </span>
                  </div>
                  <div className="card-header-right">
                    <span className="card-category">{position.category}</span>
                    <span className={`direction-badge ${position.direction}`}>
                      {position.direction.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="card-body">
                <div className="card-stats-compact">
                  <div className="price-box">
                    <div className="price-row">
                      <span className="price-label">Entry</span>
                      <span className="card-value price">{formatPrice(position.entry_price)}</span>
                    </div>
                  </div>
                  <div className="metrics-box">
                    <div className="metric-row">
                      <span className="metric-label">Qty</span>
                      <span className="card-value">{formatPrice(position.quantity)}</span>
                    </div>
                    <div className="metric-row">
                      <span className="metric-label">Open Time</span>
                      <span className="card-value time">{new Date(position.created_at).toLocaleTimeString()}</span>
                    </div>
                  </div>
                  <div className="fees-box">
                    <div className="fee-row">
                      <span className="fee-label">Entry Fee</span>
                      <span className="card-value fee">{formatPrice(position.entry_fees || position.fees || 0)}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card-footer">
                <div className="position-id">{position.position_id}</div>
                <div className="card-date">
                  <span className="time-label">Entry Time:</span> {new Date(position.created_at).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
