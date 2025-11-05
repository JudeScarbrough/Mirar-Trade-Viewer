import { useState, useCallback, useEffect, useRef } from 'react';

/**
 * Custom hook for managing WebSocket connections
 */
export function useWebSocket() {
  const [connected, setConnected] = useState(false);
  const [url, setUrl] = useState('');
  const [connectionState, setConnectionState] = useState('disconnected'); // 'disconnected', 'connecting', 'connected', 'error', 'reconnecting'
  const [errorMessage, setErrorMessage] = useState('');
  const [reconnectAttempts, setReconnectAttempts] = useState(0);
  const wsRef = useRef(null);
  const messageHandlerRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;
  const reconnectDelay = 3000;

  /**
   * Connect to WebSocket server
   */
  const connect = useCallback((wsUrl, isRetry = false) => {
    // If already connected and open, don't reconnect
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      return;
    }

    // Clear any existing reconnect timeout
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    // Clean up any existing WebSocket connection before creating a new one
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch (e) {
        // Ignore errors when closing
      }
      wsRef.current = null;
    }

    // Reset reconnect attempts if this is a manual connection (not a retry)
    if (!isRetry) {
      reconnectAttemptsRef.current = 0;
      setReconnectAttempts(0);
    }

    try {
      setConnectionState(isRetry ? 'reconnecting' : 'connecting');
      setErrorMessage('');
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;
      setUrl(wsUrl);

      // Set message handler if one was provided (before connection opens)
      if (messageHandlerRef.current) {
        console.log('[Frontend WebSocket] Setting message handler before connection opens');
        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            console.log('[Frontend WebSocket] 📨 Message received (pre-open):', data);
            messageHandlerRef.current(data);
          } catch (error) {
            console.error('[Frontend WebSocket] Error parsing message:', error);
          }
        };
      } else {
        console.warn('[Frontend WebSocket] ⚠️ No message handler when creating WebSocket');
      }

      ws.onopen = () => {
        console.log('[Frontend WebSocket] ✅ Connected to:', wsUrl);
        setConnected(true);
        setConnectionState('connected');
        reconnectAttemptsRef.current = 0;
        setReconnectAttempts(0);
        setErrorMessage('');
        // Apply message handler when connection opens
        if (messageHandlerRef.current) {
          console.log('[Frontend WebSocket] Message handler is set, ready to receive messages');
          ws.onmessage = (event) => {
            try {
              const data = JSON.parse(event.data);
              console.log('[Frontend WebSocket] 📨 Raw message received:', data);
              messageHandlerRef.current(data);
            } catch (error) {
              console.error('[Frontend WebSocket] Error parsing message:', error);
            }
          };
        } else {
          console.warn('[Frontend WebSocket] ⚠️ No message handler set when connection opened!');
        }
      };

      ws.onclose = (event) => {
        console.log('WebSocket disconnected', event.code, event.reason);
        setConnected(false);
        
        // If it was a clean close (not an error), don't reconnect
        if (event.code === 1000) {
          setConnectionState('disconnected');
          reconnectAttemptsRef.current = 0;
          setReconnectAttempts(0);
          return;
        }

        // Attempt to reconnect if we haven't exceeded max attempts
        const currentAttempts = reconnectAttemptsRef.current;
        if (currentAttempts < maxReconnectAttempts) {
          const nextAttempt = currentAttempts + 1;
          reconnectAttemptsRef.current = nextAttempt;
          setReconnectAttempts(nextAttempt);
          setConnectionState('reconnecting');
          setErrorMessage(`Connection lost. Reconnecting (attempt ${nextAttempt}/${maxReconnectAttempts})...`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect(wsUrl, true);
          }, reconnectDelay);
        } else {
          setConnectionState('error');
          setErrorMessage('Connection failed after multiple attempts. Please check the URL and try again.');
        }
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnected(false);
        setConnectionState('error');
        setErrorMessage('Connection error. Please check the WebSocket URL and server.');
      };
    } catch (error) {
      console.error('Error creating WebSocket:', error);
      setConnected(false);
      setConnectionState('error');
      setErrorMessage(error.message || 'Failed to create WebSocket connection');
    }
  }, []);

  /**
   * Disconnect from WebSocket server
   */
  const disconnect = useCallback(() => {
    // Clear any reconnect attempts
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    
    if (wsRef.current) {
      wsRef.current.close(1000); // Clean close
      wsRef.current = null;
      setConnected(false);
      setConnectionState('disconnected');
      reconnectAttemptsRef.current = 0;
      setReconnectAttempts(0);
      setErrorMessage('');
    }
  }, []);

  /**
   * Send message through WebSocket
   */
  const sendMessage = useCallback((message) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message));
    }
  }, []);

  /**
   * Set message handler
   */
  const setMessageHandler = useCallback((handler) => {
    console.log('[Frontend WebSocket] Setting message handler');
    messageHandlerRef.current = handler;
    // If WebSocket is already connected, set the handler immediately
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      console.log('[Frontend WebSocket] WebSocket already open, applying handler immediately');
      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('[Frontend WebSocket] 📨 Message received (handler set after open):', data);
          handler(data);
        } catch (error) {
          console.error('[Frontend WebSocket] Error parsing message:', error);
        }
      };
    } else if (wsRef.current) {
      console.log(`[Frontend WebSocket] WebSocket state: ${wsRef.current.readyState} (0=CONNECTING, 1=OPEN, 2=CLOSING, 3=CLOSED)`);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return {
    connect,
    disconnect,
    connected,
    url,
    connectionState,
    errorMessage,
    reconnectAttempts,
    maxReconnectAttempts,
    sendMessage,
    setMessageHandler,
  };
}
