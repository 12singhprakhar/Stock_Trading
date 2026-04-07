import yfinance as yf
from agents import agent_registry

class MarketDataProvider:
    TICKERS = ['TSLA', 'BTC-USD']
    
    @classmethod
    def get_data(cls, ticker: str):
        t = yf.Ticker(ticker)
        # Fetching 1y of data for indicators
        hist = t.history(period="1y")
        return hist
        
    @classmethod
    def evaluate(cls):
        results = []
        for ticker in cls.TICKERS:
            data = cls.get_data(ticker)
            if data.empty:
                continue
                
            current_price = float(data.iloc[-1]['Close'])
            
            # Broadcast the same window of stock data to all registered agents
            agent_actions = agent_registry.broadcast(data)
            
            for agent_name, action in agent_actions.items():
                results.append({
                    "ticker": ticker,
                    "price": current_price,
                    "agent": agent_name,
                    "action": action
                })
            
        return results
