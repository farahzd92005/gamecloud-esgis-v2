import os
from flask import Flask, request, jsonify
import psycopg2

app = Flask(__name__)

def get_db():
    return psycopg2.connect(
        host=os.environ.get("DB_HOST","postgres-service"),
        port=5432,
        dbname=os.environ.get("DB_NAME","gamecloud"),
        user=os.environ.get("DB_USER","gamecloud"),
        password=os.environ.get("DB_PASSWORD","gamecloud"),
    )

@app.route("/healthz")
def healthz():
    try:
        conn = get_db()
        conn.close()
        return "ok", 200
    except Exception:
        return "unhealthy", 503

@app.route("/api/scores", methods=["GET"])
def get_scores():
    try:
        conn = get_db()
        cur = conn.cursor()
        cur.execute("SELECT username, game, score FROM scores ORDER BY score DESC LIMIT 20")
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return jsonify([{"username":r[0],"game":r[1],"score":r[2]} for r in rows]), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/scores", methods=["POST"])
def add_score():
    data = request.json or {}
    try:
        conn = get_db()
        cur = conn.cursor()
        cur.execute("INSERT INTO scores (username, game, score) VALUES (%s, %s, %s) RETURNING id",
                     (data.get("username"), data.get("game"), data.get("score")))
        row = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        return jsonify({"id": row[0]}), 201
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=3003)