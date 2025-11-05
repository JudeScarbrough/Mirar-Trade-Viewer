import { useState, useRef, useEffect } from 'react';
import './Header.css';

export default function WebSocketControls({ onConnect, onDisconnect, connected, url: currentUrl, connectionState, errorMessage, reconnectAttempts, maxReconnectAttempts, openDropdown, setOpenDropdown, dropdownId }) {
  const [url, setUrl] = useState(currentUrl || 'ws://localhost:8765');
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

  // Sync URL with prop when it changes
  useEffect(() => {
    if (currentUrl && currentUrl !== url) {
      setUrl(currentUrl);
    }
  }, [currentUrl]);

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

  const handleConnect = () => {
    if (url.trim()) {
      onConnect(url.trim());
    }
  };

  const handleDisconnect = () => {
    onDisconnect();
  };

  return (
    <div
      className="header-dropdown-container"
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button className={`header-btn ${isOpen ? 'open' : ''} ${connectionState === 'connected' ? 'connected' : ''} ${connectionState === 'connecting' || connectionState === 'reconnecting' ? 'connecting' : ''}`}>
        <span className="header-btn-status">
          <span className={`status-dot ${connectionState === 'connected' ? 'connected' : connectionState === 'connecting' || connectionState === 'reconnecting' ? 'connecting' : 'disconnected'}`}></span>
          WebSocket
        </span>
        <span className="header-arrow">▼</span>
      </button>
      {isOpen && (
        <div className="header-dropdown-menu header-dropdown-menu-extra-wide">
          <div className="header-dropdown-section">
            <div className="header-dropdown-label">Connection Status</div>
            <div className={`header-status-indicator header-status-indicator-large ${connectionState === 'connected' ? 'connected' : connectionState === 'connecting' || connectionState === 'reconnecting' ? 'connecting' : connectionState === 'error' ? 'error' : 'disconnected'} ${connectionState === 'disconnected' ? 'full-width' : ''}`}>
              {connectionState === 'connected' && '● Connected'}
              {connectionState === 'disconnected' && '○ Disconnected'}
              {connectionState === 'connecting' && '⟳ Connecting...'}
              {connectionState === 'reconnecting' && `⟳ Reconnecting (${reconnectAttempts}/${maxReconnectAttempts})...`}
              {connectionState === 'error' && '✕ Connection Failed'}
            </div>
          </div>

          {(connectionState === 'connecting' || connectionState === 'reconnecting') && (
            <div className="header-dropdown-section">
              <div className="header-connection-progress">
                <div className="progress-bar">
                  <div className="progress-bar-fill"></div>
                </div>
                <div className="progress-text">
                  {connectionState === 'connecting' && 'Establishing connection...'}
                  {connectionState === 'reconnecting' && `Attempting to reconnect (${reconnectAttempts}/${maxReconnectAttempts})...`}
                </div>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="header-dropdown-section">
              <div className="header-error-message">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="error-icon">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="8" x2="12" y2="12"/>
                  <line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                <span>{errorMessage}</span>
              </div>
            </div>
          )}

          <div className="header-dropdown-section">
            <div className="header-dropdown-label">WebSocket URL</div>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="ws://localhost:8765"
              disabled={connectionState === 'connecting' || connectionState === 'reconnecting' || connected}
              className="header-url-input"
            />
          </div>

          {connected && currentUrl && (
            <div className="header-dropdown-section">
              <div className="header-connection-info">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="info-icon">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="16" x2="12" y2="12"/>
                  <line x1="12" y1="8" x2="12.01" y2="8"/>
                </svg>
                <span>Connected to: <code>{currentUrl}</code></span>
              </div>
            </div>
          )}

          <div className="header-dropdown-section">
            {(connectionState === 'disconnected' || connectionState === 'error') && (
              <button 
                onClick={handleConnect} 
                disabled={!url.trim() || connectionState === 'connecting'}
                className="header-dropdown-btn header-dropdown-btn-primary"
              >
                Connect
              </button>
            )}
            {connectionState === 'connected' && (
              <button onClick={handleDisconnect} className="header-dropdown-btn header-dropdown-btn-danger">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
                Disconnect
              </button>
            )}
            {(connectionState === 'connecting' || connectionState === 'reconnecting') && (
              <button 
                onClick={handleDisconnect} 
                className="header-dropdown-btn header-dropdown-btn-secondary"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="btn-icon">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
