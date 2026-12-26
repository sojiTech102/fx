from flask import Flask, jsonify, render_template, request
from sog_suite.config import Config
from sog_suite.engine import SOGV18CyberEngine

cfg = Config(platform_name="SOG Quant Terminal", version="V18-CYBER", port=5018)
engine = SOGV18CyberEngine(cfg)

app = Flask(__name__)


@app.route("/")
def index():
    return render_template("index_v18_cyber.html", state=engine.last_state)


@app.route("/api/state")
def api_state():
    return jsonify(engine.last_state)


@app.route("/api/retest", methods=["POST"])
def api_retest():
    payload = request.get_json(silent=True) or {}
    seed = payload.get("seed", cfg.seed)
    state = engine.refresh(seed=seed)
    return jsonify(state)


if __name__ == "__main__":
    print(f"[SOG Quant Terminal V18-CYBER] Running on http://127.0.0.1:{cfg.port}")
    app.run(host="127.0.0.1", port=cfg.port, debug=False)
