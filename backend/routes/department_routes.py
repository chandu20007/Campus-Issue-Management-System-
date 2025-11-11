from flask import Blueprint, request, jsonify
from database import db
from bson import ObjectId

department_bp = Blueprint("department", __name__)

# ➕ Create Department
@department_bp.route("/create", methods=["POST"])
def create_department():
    data = request.get_json()
    if db.departments.find_one({"name": data["name"]}):
        return jsonify({"error": "Department already exists"}), 400
    
    db.departments.insert_one({
        "name": data["name"],
        "description": data.get("description", "")
    })
    return jsonify({"message": "Department created successfully"}), 201


# 📋 Get All Departments
@department_bp.route("/all", methods=["GET"])
def get_departments():
    departments = list(db.departments.find())
    for d in departments:
        d["_id"] = str(d["_id"])
    return jsonify(departments)


# ✏️ Update Department
@department_bp.route("/update/<dept_id>", methods=["PUT"])
def update_department(dept_id):
    data = request.get_json()
    db.departments.update_one({"_id": ObjectId(dept_id)}, {"$set": data})
    return jsonify({"message": "Department updated"})


# ❌ Delete Department
@department_bp.route("/delete/<dept_id>", methods=["DELETE"])
def delete_department(dept_id):
    db.departments.delete_one({"_id": ObjectId(dept_id)})
    return jsonify({"message": "Department deleted"})
