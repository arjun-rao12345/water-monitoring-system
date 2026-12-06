import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { WaterReading, Alert, WaterSource, AlertStats } from '../types';
import { sourceService, alertService } from '../services/api';
import { useAuth } from './AuthContext';

interface LiveDataContextType {
  sources: WaterSource[];
  latestReadings: Record<number, WaterReading>;
  recentAlerts: Alert[];
  alertStats: AlertStats | null;
  isWsConnected: boolean;
  lastTickTime: string | null;
  totalGenerated: number;
  refreshSources: () => Promise<void>;
  refreshAlerts: () => Promise<void>;
  acknowledgeAlert: (id: number) => Promise<void>;
  resolveAlert: (id: number) => Promise<void>;
}

const LiveDataContext = createContext<LiveDataContextType | undefined>(undefined);

export const LiveDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [sources, setSources] = useState<WaterSource[]>([]);
  const [latestReadings, setLatestReadings] = useState<Record<number, WaterReading>>({});
  const [recentAlerts, setRecentAlerts] = useState<Alert[]>([]);
  const [alertStats, setAlertStats] = useState<AlertStats | null>(null);
  const [isWsConnected, setIsWsConnected] = useState<boolean>(false);
  const [lastTickTime, setLastTickTime] = useState<string | null>(null);
  const [totalGenerated, setTotalGenerated] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);

  const refreshSources = useCallback(async () => {
    try {
      const data = await sourceService.list();
      setSources(data);
      const readingsMap: Record<number, WaterReading> = {};
      data.forEach((s) => {
        if (s.latest_reading) {
          readingsMap[s.id] = s.latest_reading;
        }
      });
      setLatestReadings((prev) => ({ ...prev, ...readingsMap }));
    } catch (err) {
      console.error('Failed to fetch sources:', err);
    }
  }, []);

  const refreshAlerts = useCallback(async () => {
    try {
      const [alerts, stats] = await Promise.all([
        alertService.list({ limit: 50 }),
        alertService.getStats(),
      ]);
      setRecentAlerts(alerts);
      setAlertStats(stats);
    } catch (err) {
      console.error('Failed to fetch alerts:', err);
    }
  }, []);

  const acknowledgeAlert = async (id: number) => {
    try {
      const updated = await alertService.acknowledge(id);
      setRecentAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
      refreshAlerts();
    } catch (err) {
      console.error('Failed to acknowledge alert:', err);
    }
  };

  const resolveAlert = async (id: number) => {
    try {
      const updated = await alertService.resolve(id);
      setRecentAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
      refreshAlerts();
    } catch (err) {
      console.error('Failed to resolve alert:', err);
    }
  };

  // Connect WebSocket (only when authenticated)
  useEffect(() => {
    if (!isAuthenticated) {
      setSources([]);
      setRecentAlerts([]);
      setAlertStats(null);
      setIsWsConnected(false);
      return;
    }

    refreshSources();
    refreshAlerts();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws/live`;

    let reconnectTimer: any = null;

    const connectWs = () => {
      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setIsWsConnected(true);
          console.log('AquaTrust WebSocket connected');
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'SIMULATION_TICK' && Array.isArray(data.readings)) {
              setLastTickTime(data.timestamp);
              if (data.total_generated) setTotalGenerated(data.total_generated);

              setLatestReadings((prev) => {
                const updated = { ...prev };
                data.readings.forEach((r: WaterReading & { alerts?: Alert[] }) => {
                  updated[r.source_id] = r;
                });
                return updated;
              });

              // Check if any alerts were generated in this tick
              const tickAlerts: Alert[] = [];
              data.readings.forEach((r: any) => {
                if (r.alerts && r.alerts.length > 0) {
                  tickAlerts.push(...r.alerts);
                }
              });

              if (tickAlerts.length > 0) {
                setRecentAlerts((prev) => [...tickAlerts, ...prev].slice(0, 100));
                refreshAlerts();
              }
            }
          } catch (e) {
            // ping pong or non-json message
          }
        };

        ws.onclose = () => {
          setIsWsConnected(false);
          console.log('AquaTrust WebSocket disconnected, reconnecting in 3s...');
          reconnectTimer = setTimeout(connectWs, 3000);
        };

        ws.onerror = (err) => {
          console.error('WebSocket error:', err);
          ws.close();
        };
      } catch (e) {
        console.error('Failed to establish WebSocket:', e);
        reconnectTimer = setTimeout(connectWs, 3000);
      }
    };

    connectWs();

    // Periodic ping to keep alive
    const pingInterval = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send('ping');
      }
    }, 15000);

    return () => {
      clearInterval(pingInterval);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) wsRef.current.close();
    };
  }, [isAuthenticated, refreshSources, refreshAlerts]);

  return (
    <LiveDataContext.Provider
      value={{
        sources,
        latestReadings,
        recentAlerts,
        alertStats,
        isWsConnected,
        lastTickTime,
        totalGenerated,
        refreshSources,
        refreshAlerts,
        acknowledgeAlert,
        resolveAlert,
      }}
    >
      {children}
    </LiveDataContext.Provider>
  );
};

export const useLiveData = () => {
  const ctx = useContext(LiveDataContext);
  if (!ctx) throw new Error('useLiveData must be used within LiveDataProvider');
  return ctx;
};
