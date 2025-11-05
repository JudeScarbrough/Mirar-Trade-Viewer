import { useRef, useEffect } from 'react';
import './Header.css';

export default function DatabaseControls({ onClear, openDropdown, setOpenDropdown, dropdownId }) {
  const containerRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  
  // Use shared state to determine if this dropdown is open
  const isOpen = openDropdown === dropdownId;

  // Clear timeout if this dropdown is closed (another dropdown opened or all closed)
  useEffect(() => {
    if (!isOpen && closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
  }, [isOpen]);

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const handleMouseEnter = () => {
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    // Open this dropdown and close any other
    setOpenDropdown(dropdownId);
  };

  const handleMouseLeave = () => {
    // Only set timeout if this dropdown is currently open
    if (isOpen) {
      closeTimeoutRef.current = setTimeout(() => {
        // Double-check this dropdown is still the open one before closing
        setOpenDropdown((current) => {
          if (current === dropdownId) {
            return null;
          }
          return current;
        });
      }, 200);
    }
  };

  const handleClear = async () => {
    if (window.confirm('Are you sure you want to clear the database? This action cannot be undone.')) {
      try {
        const response = await fetch('/api/reset', {
          method: 'POST',
        });
        const result = await response.json();
        if (result.message) {
          alert('Database cleared successfully');
          onClear?.();
        } else {
          alert('Error clearing database: ' + (result.error || 'Unknown error'));
        }
      } catch (error) {
        alert('Error clearing database: ' + error.message);
      }
    }
  };

  return (
    <div
      className="header-dropdown-container"
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button className={`header-btn ${isOpen ? 'open' : ''}`}>
        Database
        <span className="header-arrow">▼</span>
      </button>
      {isOpen && (
        <div className="header-dropdown-menu">
          <div className="header-dropdown-section">
            <div className="header-dropdown-label">Database Actions</div>
            <div className="header-clear-warning">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="warning-icon">
                <path d="M12 9v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
              </svg>
              <span>This will permanently delete all positions</span>
            </div>
            <button className="header-dropdown-btn-danger" onClick={handleClear}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon">
                <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
              </svg>
              Clear Database
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

