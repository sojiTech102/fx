from datetime import datetime, timezone
from typing import Dict, Any
from .config import Config
from .backtest import run_evolution_matrix
from .mt5_bridge import MT5Bridge


class SOGV18CyberEngine:
    def __init__(self, cfg: Config):
        self.cfg = cfg
        self.mt5 = MT5Bridge(cfg.symbols)
        self.last_state: Dict[str, Any] = {}
        self.refresh()

    def refresh(self, seed: int = None) -> Dict[str, Any]:
        if seed is not None:
            self.cfg.seed = int(seed)

        evo = run_evolution_matrix(
            symbols=self.cfg.symbols,
            account_balance=self.cfg.account_balance,
            seed=self.cfg.seed,
        )
        v18 = evo["reports"]["V18-CYBER"]
        v17 = evo["reports"]["V17-CYBER"]
        ticks = self.mt5.get_live_ticks(seed=self.cfg.seed)

        notifications = []
        for tr in v18["recent_trades"][:5]:
            notifications.append({
                "id": f"SOG-{tr['trade_id']:03d}",
                "symbol": tr["symbol"],
                "side": tr["direction"],
                "session": tr["session"],
                "entry": tr["entry"],
                "sl": tr["sl"],
                "tp1": tr["tp1"],
                "tp2": tr["tp2"],
                "tp3": tr["tp3"],
                "accuracy_pct": tr["accuracy_pct"],
                "confluence": tr["confluence"],
                "message": (
                    f"{tr['symbol']} {tr['direction']} @ {tr['entry']} | "
                    f"SL {tr['sl']} | TP1 {tr['tp1']} / TP2 {tr['tp2']} / TP3 {tr['tp3']} | "
                    f"Acc {tr['accuracy_pct']}%"
                ),
            })

        self.last_state = {
            "platform_name": self.cfg.platform_name,
            "version": self.cfg.version,
            "port": self.cfg.port,
            "auto_refresh_seconds": self.cfg.auto_refresh_seconds,
            "slider_interval_seconds": self.cfg.slider_interval_seconds,
            "timestamp_utc": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC"),
            "mt5_status": {
                "mode": self.mt5.mode,
                "connected": self.mt5.connected,
                "account": self.mt5.account_info,
                "ticks_sample": ticks[:10],
            },
            "delta_win_rate_vs_v17": round(v18["win_rate"] - v17["win_rate"], 1),
            "v18_cyber": v18,
            "v17_cyber": v17,
            "evolution_matrix": evo["matrix"],
            "notifications": notifications,
        }
        return self.last_state
