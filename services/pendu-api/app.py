import os, json, random
from flask import Flask, request, jsonify
import redis

app = Flask(__name__)
r = redis.Redis(host=os.environ.get("REDIS_HOST","redis-service"), port=6379, decode_responses=True)

WORDS = ["kubernetes","docker","devops","pipeline","microservice","container","orchestration","deployment","namespace","ingress"]

@app.route("/healthz")
def healthz():
    try:
        r.ping()
        return "ok", 200
    except Exception:
        return "unhealthy", 503

@app.route("/api/pendu/start", methods=["POST"])
def start_game():
    word = random.choice(WORDS)
    game_id = f"pendu:{os.urandom(4).hex()}"
    r.hset(game_id, mapping={"word": word, "tried": "", "max": "8"})
    r.expire(game_id, 3600)
    mask = "".join(c if c in "" else "_" for c in word)
    return jsonify({"game_id": game_id, "word": mask, "tries_left": 8, "tried": ""}), 201

@app.route("/api/pendu/guess", methods=["POST"])
def guess():
    data = request.json or {}
    gid = data.get("game_id","")
    letter = data.get("letter","").lower()
    if not gid or not letter or len(letter) != 1:
        return jsonify({"error":"game_id and single letter required"}), 400
    if not r.exists(gid):
        return jsonify({"error":"game not found"}), 404
    word = r.hget(gid, "word")
    tried = r.hget(gid, "tried") or ""
    mx = int(r.hget(gid, "max") or 8)
    if letter in tried:
        mask = "".join(c if c in tried else "_" for c in word)
        return jsonify({"word": mask, "tries_left": mx - len(set(tried) - set(word)), "tried": tried, "won": set(word) <= set(tried)}), 200
    tried += letter
    r.hset(gid, "tried", tried)
    wrong = len(set(tried) - set(word))
    left = mx - wrong
    won = set(word) <= set(tried)
    mask = "".join(c if c in tried else "_" for c in word)
    return jsonify({"word": mask, "tries_left": left, "tried": tried, "won": won, "lost": left <= 0 and not won}), 200

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5002)