from flask import Blueprint, request, jsonify
from database import db
from datetime import datetime, timezone
from schemas import FeedbackSchema
from marshmallow import ValidationError
from utils.datetime_utils import to_rfc3339

feedback_bp = Blueprint("feedback", __name__)

_feedback_schema = FeedbackSchema()


# ➕ Create Feedback
@feedback_bp.route("/create", methods=["POST"])
def create_feedback():
    try:
        data = request.get_json() or {}
        # Validate and deserialize
        validated = _feedback_schema.load(data)

        complaint_id = validated["complaint_id"]
        user_id = validated["user_id"]
        rating = validated["rating"]
        comment = validated.get("comment")

        # If a complaint_id was provided, ensure feedback is not duplicated for that complaint
        if complaint_id:
            existing = db.feedbacks.find_one({"complaint_id": complaint_id})
            if existing:
                return jsonify({"error": "Feedback already submitted for this complaint"}), 400

        now = datetime.now(timezone.utc)
        feedback = {
            "complaint_id": complaint_id,
            "user_id": user_id,
            "rating": rating,
            "comment": comment,
            "created_at": now,
        }
        res = db.feedbacks.insert_one(feedback)
        feedback["_id"] = str(res.inserted_id)
        feedback["created_at"] = to_rfc3339(feedback["created_at"])
        return jsonify(feedback), 201
    except ValidationError as ve:
        return jsonify({"error": "Validation failed", "details": ve.messages}), 400
    except Exception as e:
        return jsonify({"error": "Failed to create feedback", "details": str(e)}), 500


# 📋 Get All Feedbacks
@feedback_bp.route("/all", methods=["GET"])
def get_all_feedbacks():
    try:
        feedbacks = list(db.feedbacks.find())
        for f in feedbacks:
            f["_id"] = str(f["_id"])
            f["created_at"] = to_rfc3339(f.get("created_at"))
        return jsonify(feedbacks)
    except Exception as e:
        return jsonify({"error": "Failed to fetch feedbacks", "details": str(e)}), 500


# 📊 Get Feedback by Complaint ID
@feedback_bp.route("/complaint/<complaint_id>", methods=["GET"])
def get_feedback_by_complaint(complaint_id):
    try:
        feedback = db.feedbacks.find_one({"complaint_id": complaint_id})
        if feedback:
            feedback["_id"] = str(feedback["_id"])
            feedback["created_at"] = to_rfc3339(feedback.get("created_at"))
            return jsonify(feedback)
        return jsonify({"message": "No feedback found"}), 404
    except Exception as e:
        return jsonify({"error": "Failed to fetch feedback", "details": str(e)}), 500
