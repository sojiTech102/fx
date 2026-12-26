from dataclasses import dataclass, field
from typing import List


@dataclass
class Config:
    platform_name: str = "SOG Quant Terminal"
    version: str = "V18-CYBER"
    profile_key: str = "sog_v18_orb_pullback_mtp_cyber"
    port: int = 5018
    account_balance: float = 100000.0
    risk_per_trade_pct: float = 0.75
    auto_refresh_seconds: int = 20
    slider_interval_seconds: int = 8
    symbols: List[str] = field(default_factory=lambda: [
        "EURUSD", "GBPUSD", "USDJPY", "USDCHF", "USDCAD", "AUDUSD", "NZDUSD",
        "EURGBP", "EURJPY", "EURCHF", "EURAUD", "EURCAD", "EURNZD",
        "GBPJPY", "GBPCHF", "GBPAUD", "GBPCAD", "GBPNZD",
        "AUDJPY", "AUDCHF", "AUDCAD", "AUDNZD",
        "NZDJPY", "NZDCHF", "NZDCAD",
        "CADJPY", "CADCHF", "CHFJPY",
        "XAUUSD",
    ])
    timeframe: str = "M15"
    sl_atr_mult: float = 2.25
    tp1_atr_mult: float = 0.72
    tp2_atr_mult: float = 1.22
    tp3_atr_mult: float = 1.85
    seed: int = 1800
