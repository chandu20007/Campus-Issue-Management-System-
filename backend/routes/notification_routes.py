from flask import Blueprint, request, jsonify
from database import db
from datetime import datetime, timezone
from bson import ObjectId

notification_bp = Blueprint("notification", __name__)

# ➕ Create Notification
@notification_bp.route("/create", methods=["POST"])
def create_notification():
    data = request.get_json()
    now = datetime.now(timezone.utc)
    notification = {
        "user_id": data["user_id"],
        "message": data["message"],
        "complaint_id": data.get("complaint_id"),
        "is_read": False,
        "created_at": now
    }
    db.notifications.insert_one(notification)
    return jsonify({"message": "Notification created successfully"}), 201


# 📋 Get Notifications for a User
@notification_bp.route("/user/<user_id>", methods=["GET"])
def get_user_notifications(user_id):
    notifs = list(db.notifications.find({"user_id": user_id}).sort("created_at", -1))
    for n in notifs:
        n["_id"] = str(n["_id"])
    return jsonify(notifs)


# 🟢 Mark Notification as Read
@notification_bp.route("/read/<notif_id>", methods=["PUT"])
def mark_read(notif_id):
    db.notifications.update_one({"_id": ObjectId(notif_id)}, {"$set": {"is_read": True}})
    return jsonify({"message": "Notification marked as read"})
