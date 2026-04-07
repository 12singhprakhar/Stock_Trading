class AgentRegistry:
    def __init__(self):
        self._agents = {}

    def register(self, name: str, agent):
        self._agents[name] = agent

    def broadcast(self, data):
        # MCP-inspired: Broadcast the exact same state/data to all registered agents
        results = {}
        for name, agent in self._agents.items():
            results[name] = agent.evaluate(data)
        return results

# Strategy 1: Trend Follower (Moving Average Crossover)
class TrendFollower:
    def evaluate(self, df):
        sma_short = df['Close'].rolling(window=5).mean()
        sma_long = df['Close'].rolling(window=20).mean()
        if sma_short.iloc[-1] > sma_long.iloc[-1]:
            return "BUY"
        elif sma_short.iloc[-1] < sma_long.iloc[-1]:
            return "SELL"
        return "HOLD"

# Strategy 2: Contrarian (RSI - Relative Strength Index)
class Contrarian:
    def evaluate(self, df):
        # Calculate RSI
        delta = df['Close'].diff()
        gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
        rs = gain / loss
        rsi = 100 - (100 / (1+rs))
        
        # Contrarian logic: Lower thresholds to see more active trades in demo
        if rsi.iloc[-1] < 40:
            return "BUY"
        elif rsi.iloc[-1] > 60:
            return "SELL"
        return "HOLD"

# Global registry instance
agent_registry = AgentRegistry()
agent_registry.register("TrendFollower", TrendFollower())
agent_registry.register("Contrarian", Contrarian())
