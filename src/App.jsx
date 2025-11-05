import { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import OpenPositions from './components/OpenPositions';
import ClosedPositions from './components/ClosedPositions';
import { useWebSocket } from './hooks/useWebSocket';

function App() {
  const { connect, disconnect, connected, url, connectionState, errorMessage, reconnectAttempts, maxReconnectAttempts, setMessageHandler } = useWebSocket();
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Handle WebSocket messages by triggering refresh
  useEffect(() => {
    console.log('[App] Setting up WebSocket message handler');
    const handler = (message) => {
      console.log('[App] 🔔 WebSocket message received:', message.type, message.position_id || 'N/A', message);
      
      // For price updates, trigger immediate refresh
      if (message.type === 'price_update') {
        console.log(`[App] 💰 Price update received: position_id=${message.position_id}, current_price=${message.current_price}`);
        // Trigger immediate refresh
        setRefreshTrigger((prev) => {
          const next = prev + 1;
          console.log(`[App] 🔄 Triggering refresh: ${prev} -> ${next}`);
          return next;
        });
      } else {
        // For other messages, also refresh
        console.log(`[App] 🔄 Other message type "${message.type}", triggering refresh`);
        setRefreshTrigger((prev) => {
          const next = prev + 1;
          console.log(`[App] 🔄 Triggering refresh: ${prev} -> ${next}`);
          return next;
        });
      }
    };
    setMessageHandler(handler);
  }, [setMessageHandler]);

  const handleConnect = useCallback(async (wsUrl) => {
    // Connect via WebSocket hook
    connect(wsUrl);

    // Also notify backend to connect (for server-side processing)
    try {
      await fetch('/api/websocket/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: wsUrl }),
      });
    } catch (error) {
      console.error('Error notifying backend:', error);
    }
  }, [connect]);

  const handleDisconnect = useCallback(async () => {
    disconnect();

    // Also notify backend
    try {
      await fetch('/api/websocket/disconnect', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Error notifying backend:', error);
    }
  }, [disconnect]);

  const handleDatabaseClear = useCallback(() => {
    // Trigger refresh after database clear
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  return (
    <div className="app">
      <Header
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        connected={connected}
        url={url}
        connectionState={connectionState}
        errorMessage={errorMessage}
        reconnectAttempts={reconnectAttempts}
        maxReconnectAttempts={maxReconnectAttempts}
        onDatabaseClear={handleDatabaseClear}
      />
      <main className="app-main">
        <div className="panels-container">
          <ClosedPositions refreshTrigger={refreshTrigger} />
          <OpenPositions refreshTrigger={refreshTrigger} />
        </div>
      </main>
    </div>
  );
}

export default App;
