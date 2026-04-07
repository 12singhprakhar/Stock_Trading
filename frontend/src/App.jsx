import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { Zap, Activity, Clock, Server, ArrowUpRight, ArrowDownRight, RefreshCw, BarChart2 } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Utility for Tailwind class merging */
export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const API_BASE = 'http://127.0.0.1:8000';

export default function App() {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tickLoading, setTickLoading] = useState(false);

  const fetchTrades = async () => {
    try {
      const response = await axios.get(`${API_BASE}/trades?limit=100`);
      // Trades come back sorted by timestamp desc (newest first).
      setTrades(response.data);
    } catch (error) {
      console.error("Error fetching trades:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrades();
    // Optional: Refresh every 10 seconds
    const interval = setInterval(fetchTrades, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleTick = async () => {
    setTickLoading(true);
    try {
      await axios.post(`${API_BASE}/tick`);
      await fetchTrades(); // Refresh the data
    } catch (error) {
      console.error("Error processing tick:", error);
    } finally {
      setTickLoading(false);
    }
  };

  // Prepare chart data (needs to be sorted ascending by time for the chart)
  const chartData = useMemo(() => {
    const reversed = [...trades].reverse();
    // Group by timestamp to align TSLA and BTC on the same X-axis points if possible
    const grouped = {};
    
    reversed.forEach(trade => {
      const timeLabel = format(parseISO(trade.timestamp), 'HH:mm:ss');
      if (!grouped[timeLabel]) {
        grouped[timeLabel] = { time: timeLabel, rawTime: parseISO(trade.timestamp).getTime() };
      }
      // If there are multiple trades for the same ticker at the same second, we just take the last one or average it
      grouped[timeLabel][trade.ticker] = trade.price;
    });

    return Object.values(grouped).sort((a, b) => a.rawTime - b.rawTime);
  }, [trades]);

  return (
    <div className="min-h-screen p-4 md:p-8 space-y-6">
      
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card border border-border p-6 rounded-2xl shadow-xl glass">
        <div className="flex items-center gap-4">
          <div className="bg-brand/20 p-3 rounded-xl border border-brand/30 shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            <Activity className="w-8 h-8 text-brand" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
              Nexus Terminal
            </h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1 font-medium">
              <span className="flex h-2 w-2 rounded-full bg-up animate-pulse"></span>
              System Online &bull; Latency: 12ms
            </div>
          </div>
        </div>

        <button 
          onClick={handleTick}
          disabled={tickLoading}
          className="group relative overflow-hidden flex items-center gap-2 bg-gradient-to-br from-brand to-brand-hover hover:from-white hover:to-white hover:text-brand text-white font-bold py-3 px-8 rounded-xl transition-all duration-300 shadow-[0_0_20px_rgba(59,130,246,0.4)] hover:shadow-[0_0_25px_rgba(255,255,255,0.6)] disabled:opacity-50 disabled:cursor-not-allowed scale-100 hover:scale-[1.02]"
        >
           <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay"></div>
          {tickLoading ? (
            <RefreshCw className="w-5 h-5 animate-spin" />
          ) : (
            <Zap className="w-5 h-5 group-hover:scale-110 transition-transform" />
          )}
          <span className="tracking-widest uppercase z-10">{tickLoading ? 'Processing...' : 'Manual Tick'}</span>
        </button>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart Area */}
        <div className="lg:col-span-2 terminal-card flex flex-col min-h-[450px]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-brand" />
              Price Action History
            </h2>
          </div>
          <div className="flex-1 w-full relative">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                  <XAxis 
                    dataKey="time" 
                    stroke="#94a3b8" 
                    tick={{ fill: '#94a3b8', fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={30}
                  />
                  {/* Left Y Axis for higher priced items like BTC */}
                  <YAxis 
                    yAxisId="left" 
                    stroke="#94a3b8" 
                    tick={{ fill: '#94a3b8', fontSize: 12 }} 
                    tickFormatter={(val) => `$${val.toLocaleString()}`}
                    tickLine={false}
                    axisLine={false}
                  />
                  {/* Right Y Axis for lower priced items like TSLA */}
                  <YAxis 
                    yAxisId="right" 
                    orientation="right" 
                    stroke="#94a3b8" 
                    tick={{ fill: '#94a3b8', fontSize: 12 }} 
                    tickFormatter={(val) => `$${val}`}
                    tickLine={false}
                    axisLine={false}
                  />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '0.5rem', color: '#f8fafc', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)' }}
                    itemStyle={{ color: '#f8fafc', fontWeight: 'bold' }}
                  />
                  <Legend wrapperStyle={{ paddingTop: '20px' }} />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="BTC-USD" 
                    stroke="#f59e0b" // Amber for BTC
                    strokeWidth={3} 
                    dot={{ r: 3, fill: '#1e293b', strokeWidth: 2 }} 
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    name="BTC (USD)"
                  />
                  <Line 
                    yAxisId="right"
                    type="monotone" 
                    dataKey="TSLA" 
                    stroke="#3b82f6" // Blue for TSLA
                    strokeWidth={3} 
                    dot={{ r: 3, fill: '#1e293b', strokeWidth: 2 }} 
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    name="TSLA (USD)"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground flex-col gap-3">
                <Server className="w-12 h-12 opacity-20" />
                <p>Awaiting market data. Press Manual Tick to begin.</p>
              </div>
            )}
          </div>
        </div>

        {/* Trade Log */}
        <div className="terminal-card flex flex-col h-[450px] lg:h-auto overflow-hidden">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-border/50">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Clock className="w-5 h-5 text-brand" />
              Real-time Trade Log
            </h2>
            <div className="bg-muted text-xs px-2 py-1 rounded absolute top-6 right-6 font-mono">
              {trades.length} RECS
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            {loading ? (
              <div className="flex justify-center items-center h-full">
                <RefreshCw className="w-6 h-6 text-brand animate-spin" />
              </div>
            ) : trades.length === 0 ? (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                No trades recorded.
              </div>
            ) : (
              <div className="space-y-3">
                {trades.map((trade) => {
                  const isBuy = trade.action === 'BUY';
                  const isSell = trade.action === 'SELL';
                  
                  return (
                    <div 
                      key={trade._id} 
                      className="group flex flex-col p-3 rounded-lg bg-card border border-border/50 hover:border-border transition-all hover:bg-muted/30"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "px-2 py-0.5 rounded text-xs font-bold tracking-wider",
                            isBuy ? "bg-up/20 text-up" : isSell ? "bg-down/20 text-down" : "bg-muted text-muted-foreground"
                          )}>
                            {trade.action}
                          </span>
                          <span className="font-bold tracking-wide">{trade.ticker}</span>
                        </div>
                        <div className="flex items-center gap-1 font-mono text-sm">
                          {isBuy ? <ArrowUpRight className="w-3.5 h-3.5 text-up" /> : <ArrowDownRight className="w-3.5 h-3.5 text-down" />}
                          ${trade.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                      </div>
                      <div className="flex justify-between items-center text-xs text-muted-foreground">
                        <span className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <Server className="w-3 h-3" />
                          {trade.agent}
                        </span>
                        <span className="font-mono opacity-60">
                          {format(parseISO(trade.timestamp), 'HH:mm:ss.SSS')}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
