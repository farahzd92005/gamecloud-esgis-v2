import os, json, random
from flask import Flask, request, jsonify
import redis

app = Flask(__name__)
r = redis.Redis(host=os.environ.get("REDIS_HOST","redis-service"), port=6379, decode_responses=True)

DECKS = {
    "devops": [
        {"id":"c1","term":"CI/CD","def":"Continuous Integration / Continuous Delivery"},
        {"id":"c2","term":"Pod","def":"Plus petite unite deployable dans K8s"},
        {"id":"c3","term":"Helm","def":"Package manager pour Kubernetes"},
        {"id":"c4","term":"Ingress","def":"Route le traffic HTTP/HTTPS vers les services"},
        {"id":"c5","term":"Secret","def":"Objet K8s pour stocker des donnees sensibles"},
    ]
}

@app.route("/healthz")
def healthz():
    try:
        r.ping()
        return "ok", 200
    except Exception:
        return "unhealthy", 503

@app.route("/api/memory/decks", methods=["GET"])
def list_decks():
    return jsonify(list(DECKS.keys()))

@app.route("/api/memory/cards/<deck>", methods=["GET"])
def get_cards(deck):
    if deck in DECKS:
        return jsonify(DECKS[deck])
    return jsonify({"error":"deck not found"}), 404

@app.route("/api/memory/score", methods=["POST"])
def save_score():
    data = request.json or {}
    key = f"memory:{data.get('username','anon')}"
    r.hset(key, mapping={"score": data.get("score",0), "time": data.get("time","")})
    return jsonify({"status":"saved"}), 200

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=3002)