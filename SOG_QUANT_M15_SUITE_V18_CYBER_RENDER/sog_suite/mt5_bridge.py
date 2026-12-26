from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import random

try:
    import MetaTrader5 as mt5  # type: ignore
    MT5_PKG_AVAILABLE = True
except Exception:
    mt5 = None
    MT5_PKG_AVAILABLE = False


class MT5Bridge:
    """
    Real MT5 connector with automatic simulation fallback when MetaTrader5
    terminal is not logged in or running on a non-MT5 host.
    """

    def __init__(self, symbols: List[str]):
        self.symbols = symbols
        self.connected = False
        self.mode = "SIMULATION_FALLBACK"
        self.account_info: Dict[str, Any] = {
            "login": None,
            "server": "Simulated-M15-Feed",
            "balance": 100000.0,
            "equity": 100000.0,
            "currency": "USD",
        }

    def connect(self) -> Dict[str, Any]:
        if MT5_PKG_AVAILABLE and mt5 is not None:
            try:
                if mt5.initialize():
                    info = mt5.account_info()
                    if info is not None:
                        self.connected = True
                        self.mode = "MT5_LIVE"
                        self.account_info = {
                            "login": info.login,
                            "server": info.server,
                            "balance": float(info.balance),
                            "equity": float(info.equity),
                            "currency": info.currency,
                        }
                        return self.account_info
            except Exception:
                pass
        self.connected = False
        self.mode = "SIMULATION_FALLBACK"
        return self.account_info

    def get_live_ticks(self, seed: int = 1800) -> List[Dict[str, Any]]:
        self.connect()
        now_utc = datetime.now(timezone.utc).strftime("%H:%M:%S UTC")
        rows: List[Dict[str, Any]] = []
        for idx, sym in enumerate(self.symbols):
            if self.connected and mt5 is not None:
                tick = mt5.symbol_info_tick(sym)
                if tick is not None:
                    rows.append({
                        "symbol": sym,
                        "bid": round(float(tick.bid), 5),
                        "ask": round(float(tick.ask), 5),
                        "source": "MT5_LIVE",
                        "time": now_utc,
                    })
                    continue
            rng = random.Random(seed + idx * 31 + (int(datetime.now(timezone.utc).timestamp()) // 20))
            base = 2645.0 if "XAU" in sym else (154.2 if "JPY" in sym else 1.12)
            step = 0.25 if "XAU" in sym else (0.04 if "JPY" in sym else 0.0004)
            bid = base + rng.uniform(-step, step)
            spread = step * 0.25
            rows.append({
                "symbol": sym,
                "bid": round(bid, 5),
                "ask": round(bid + spread, 5),
                "source": "SIM_FALLBACK",
                "time": now_utc,
            })
        return rows
