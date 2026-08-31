import os
from flask import Flask, request, jsonify
import psycopg2
import jwt
import hashlib
from datetime import datetime, timedelta

app = Flask(__name__)
SECRET_KEY = os.environ.get("SECRET_KEY", "gamecloud-dev-secret")

def get_db():
    return psycopg2.connect(
        host=os.environ.get("DB_HOST", "postgres-service"),
        port=5432,
        dbname=os.environ.get("DB_NAME", "gamecloud"),
        user=os.environ.get("DB_USER", "gamecloud"),
        password=os.environ.get("DB_PASSWORD", "gamecloud"),
    )

@app.route("/healthz")
def healthz():
    try:
        conn = get_db()
        conn.close()
        return "ok", 200
    except Exception:
        return "unhealthy", 503

@app.route("/api/auth/register", methods=["POST"])
def register():
    data = request.json or {}
    username = data.get("username", "")
    password = data.get("password", "")
    if not username or not password:
        return jsonify({"error": "username and password required"}), 400
    pw_hash = hashlib.sha256(password.encode()).hexdigest()
    try:
        conn = get_db()
        cur = conn.cursor()
        cur.execute("INSERT INTO users (username, password_hash) VALUES (%s, %s) ON CONFLICT DO NOTHING RETURNING id", (username, pw_hash))
        row = cur.fetchone()
        conn.commit()
        cur.close()
        conn.close()
        if row:
            return jsonify({"id": row[0], "username": username}), 201
        return jsonify({"error": "user already exists"}), 409
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/auth/login", methods=["POST"])
def login():
    data = request.json or {}
    username = data.get("username", "")
    password = data.get("password", "")
    pw_hash = hashlib.sha256(password.encode()).hexdigest()
    try:
        conn = get_db()
        cur = conn.cursor()
        cur.execute("SELECT id, username FROM users WHERE username=%s AND password_hash=%s", (username, pw_hash))
        row = cur.fetchone()
        cur.close()
        conn.close()
        if row:
            token = jwt.encode({"user_id": row[0], "username": row[1], "exp": datetime.utcnow() + timedelta(hours=24)}, SECRET_KEY, algorithm="HS256")
            return jsonify({"token": token, "username": row[1]}), 200
        return jsonify({"error": "invalid credentials"}), 401
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001)