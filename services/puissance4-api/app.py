import os, json
from flask import Flask, request, jsonify
import redis

app = Flask(__name__)
r = redis.Redis(host=os.environ.get("REDIS_HOST","redis-service"), port=6379, decode_responses=True)
ROWS, COLS = 6, 7

def check_win(board, row, col, player):
    directions = [(0,1),(1,0),(1,1),(1,-1)]
    for dr, dc in directions:
        count = 1
        for sign in [1, -1]:
            for i in range(1, 4):
                nr, nc = row + dr*sign*i, col + dc*sign*i
                if 0 <= nr < ROWS and 0 <= nc < COLS and board[nr][nc] == player:
                    count += 1
                else:
                    break
        if count >= 4:
            return True
    return False

@app.route("/healthz")
def healthz():
    try:
        r.ping()
        return "ok", 200
    except Exception:
        return "unhealthy", 503

@app.route("/api/puissance4/start", methods=["POST"])
def start():
    gid = f"p4:{os.urandom(4).hex()}"
    board = [["" for _ in range(COLS)] for _ in range(ROWS)]
    r.set(gid, json.dumps({"board": board, "turn": "R", "winner": None}))
    r.expire(gid, 7200)
    return jsonify({"game_id": gid, "turn": "R"}), 201

@app.route("/api/puissance4/play", methods=["POST"])
def play():
    data = request.json or {}
    gid = data.get("game_id","")
    col = data.get("column")
    if not gid or col is None:
        return jsonify({"error":"game_id and column required"}), 400
    raw = r.get(gid)
    if not raw:
        return jsonify({"error":"game not found"}), 404
    state = json.loads(raw)
    if state["winner"]:
        return jsonify({"error":"game over", "winner": state["winner"]}), 200
    player = state["turn"]
    col = int(col)
    if not 0 <= col < COLS:
        return jsonify({"error":"invalid column"}), 400
    row = -1
    for r_idx in range(ROWS-1, -1, -1):
        if state["board"][r_idx][col] == "":
            row = r_idx
            break
    if row < 0:
        return jsonify({"error":"column full"}), 400
    state["board"][row][col] = player
    if check_win(state["board"], row, col, player):
        state["winner"] = player
    else:
        state["turn"] = "Y" if player == "R" else "R"
    r.set(gid, json.dumps(state))
    return jsonify({"board": state["board"], "turn": state["turn"], "winner": state["winner"]}), 200

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5003)