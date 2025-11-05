import { useState, useEffect } from 'react';
import Filters from './Filters';
import './Positions.css';

export default function ClosedPositions({ refreshTrigger }) {
  const [allPositions, setAllPositions] = useState([]);
  const [filters, setFilters] = useState({
    category: null,
    asset: null,
    base: null,
    direction: null,
  });

  const fetchAllPositions = async () => {
    try {
      const response = await fetch('/api/positions/closed');
      const data = await response.json();
      setAllPositions(data);
    } catch (error) {
      console.error('Error fetching all closed positions:', error);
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
    }).sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at)); // Sort by close time, most recent first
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

  const calculatePriceChange = (entryPrice, closePrice) => {
    if (!entryPrice || !closePrice) return null;
    const change = ((closePrice - entryPrice) / entryPrice) * 100;
    return change;
  };

  return (
    <div className="positions-panel closed-positions">
      <div className="panel-header">
        <h2>Closed Positions</h2>
        <span className="count-badge">{filteredPositions.length}</span>
      </div>
      <Filters
        filters={filters}
        onFilterChange={handleFilterChange}
        filterOptions={filterOptions}
      />
      <div className="positions-grid">
        {filteredPositions.length === 0 ? (
          <div className="empty-state">No closed positions</div>
        ) : (
          filteredPositions.map((position) => (
            <div key={position.id} className="position-card closed-card">
              <div className="card-header">
                <div className="card-title-section">
                  <div className="card-title-left">
                    <h3 className="card-title">
                      {position.asset}
                      <span className="card-base"> / {position.base}</span>
                    </h3>
                  </div>
                  <div className={`pnl-inline ${position.pnl >= 0 ? 'profit' : 'loss'}`}>
                    <span className="pnl-label">PnL</span>
                    <span className="pnl-value">
                      {position.pnl !== null ? `${formatPrice(position.pnl)} ${position.base}` : 'N/A'}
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
                    <div className="price-row">
                      <span className="price-label">Close</span>
                      <span className="card-value price">{formatPrice(position.close_price)}</span>
                    </div>
                    {calculatePriceChange(position.entry_price, position.close_price) !== null && (
                      <div className="price-row">
                        <span className="price-label">Change</span>
                        <span className={`price-change ${calculatePriceChange(position.entry_price, position.close_price) >= 0 ? 'positive' : 'negative'}`}>
                          {calculatePriceChange(position.entry_price, position.close_price) > 0 ? '+' : ''}
                          {calculatePriceChange(position.entry_price, position.close_price).toFixed(2)}%
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="metrics-box">
                    <div className="metric-row">
                      <span className="metric-label">Qty</span>
                      <span className="card-value">{formatPrice(position.quantity)}</span>
                    </div>
                    <div className="metric-row">
                      <span className="metric-label">Duration</span>
                      <span className="card-value">{formatDuration(position.created_at, position.updated_at)}</span>
                    </div>
                  </div>
                  <div className="fees-box">
                    <div className="fee-row">
                      <span className="fee-label">Entry Fee</span>
                      <span className="card-value fee">{formatPrice(position.entry_fees || 0)}</span>
                    </div>
                    <div className="fee-row">
                      <span className="fee-label">Exit Fee</span>
                      <span className="card-value fee">{formatPrice(position.exit_fees || 0)}</span>
                    </div>
                    <div className="fee-row">
                      <span className="fee-label">Total Fee</span>
                      <span className="card-value fee">{formatPrice((position.entry_fees || 0) + (position.exit_fees || 0))}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="card-footer">
                <div className="position-id">{position.position_id}</div>
                <div className="card-date">
                  <span className="time-label">Entry Time:</span> {new Date(position.created_at).toLocaleTimeString()}
                </div>
                <div className="card-date">
                  <span className="time-label">Exit Time:</span> {new Date(position.updated_at).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
