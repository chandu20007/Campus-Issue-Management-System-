from flask import Blueprint, request, jsonify
from database import db
from datetime import datetime, timezone

activity_bp = Blueprint("activity", __name__)

# ➕ Log an Activity
@activity_bp.route("/log", methods=["POST"])
def log_activity():
    data = request.get_json()
    now = datetime.now(timezone.utc)
    log = {
        "user_id": data["user_id"],
        "action": data["action"],
        "complaint_id": data.get("complaint_id"),
        "details": data.get("details"),
        "timestamp": now
    }
    db.activities.insert_one(log)
    return jsonify({"message": "Activity logged"}), 201


# 📋 Get All Logs
@activity_bp.route("/all", methods=["GET"])
def get_all_logs():
    logs = list(db.activities.find().sort("timestamp", -1))
    for l in logs:
        l["_id"] = str(l["_id"])
    return jsonify(logs)


# 🔍 Get Logs by Complaint
@activity_bp.route("/complaint/<complaint_id>", methods=["GET"])
def get_logs_by_complaint(complaint_id):
    logs = list(db.activities.find({"complaint_id": complaint_id}).sort("timestamp", -1))
    for l in logs:
        l["_id"] = str(l["_id"])
    return jsonify(logs)
