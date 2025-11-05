import { useState } from 'react';
import WebSocketControls from './WebSocketControls';
import DatabaseControls from './DatabaseControls';
import './Header.css';

export default function Header({ onConnect, onDisconnect, connected, url, connectionState, errorMessage, reconnectAttempts, maxReconnectAttempts, onDatabaseClear }) {
  // Shared state to track which dropdown is open (only one at a time)
  const [openDropdown, setOpenDropdown] = useState(null);

  return (
    <header className="app-header">
      <div className="header-content">
        <h1>Mirar - Trading Position Viewer</h1>
        <div className="header-controls">
          <WebSocketControls
            onConnect={onConnect}
            onDisconnect={onDisconnect}
            connected={connected}
            url={url}
            connectionState={connectionState}
            errorMessage={errorMessage}
            reconnectAttempts={reconnectAttempts}
            maxReconnectAttempts={maxReconnectAttempts}
            openDropdown={openDropdown}
            setOpenDropdown={setOpenDropdown}
            dropdownId="websocket"
          />
          <DatabaseControls 
            onClear={onDatabaseClear}
            openDropdown={openDropdown}
            setOpenDropdown={setOpenDropdown}
            dropdownId="database"
          />
        </div>
      </div>
    </header>
  );
}

