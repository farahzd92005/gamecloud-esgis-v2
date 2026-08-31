import os, json
from flask import Flask, request, jsonify
import redis

app = Flask(__name__)
r = redis.Redis(host=os.environ.get("REDIS_HOST","redis-service"), port=6379, decode_responses=True)

QUESTIONS = [
    {"id":1,"q":"DevOps = Dev + Ops ?","options":["Vrai","Faux"],"answer":0},
    {"id":2,"q":"Kubernetes est un orchestrateur ?","options":["Vrai","Faux"],"answer":0},
    {"id":3,"q":"Docker remplace les VMs ?","options":["Toujours","Parfois","Jamais"],"answer":1},
    {"id":4,"q":"CI signifie Continuous Integration ?","options":["Vrai","Faux"],"answer":0},
    {"id":5,"q":"Helm est le package manager de K8s ?","options":["Vrai","Faux"],"answer":0},
]

@app.route("/healthz")
def healthz():
    try:
        r.ping()
        return "ok", 200
    except Exception:
        return "unhealthy", 503

@app.route("/api/quiz/questions", methods=["GET"])
def get_questions():
    return jsonify(QUESTIONS)

@app.route("/api/quiz/answer", methods=["POST"])
def submit_answer():
    data = request.json or {}
    qid = data.get("question_id")
    ans = data.get("answer")
    for q in QUESTIONS:
        if q["id"] == qid:
            correct = q["answer"] == ans
            key = f"quiz:{data.get('username','anon')}"
            r.hincrby(key, "total", 1)
            if correct:
                r.hincrby(key, "correct", 1)
            return jsonify({"correct": correct, "answer": q["answer"]}), 200
    return jsonify({"error": "question not found"}), 404

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=3001)