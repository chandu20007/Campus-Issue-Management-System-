from flask import Blueprint, request, jsonify
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
import jwt, os
from bson.objectid import ObjectId
from datetime import datetime, timezone, timedelta
from database import db
from schemas import AuthSchema
from marshmallow import ValidationError
import logging
from utils.datetime_utils import to_rfc3339

_auth_schema = AuthSchema()

auth_bp = Blueprint("auth", __name__)

# Ensure blueprint-level CORS is enabled (helps when app-level CORS isn't active yet)
frontend_origin = os.getenv("FRONTEND_URL")
if frontend_origin:
    CORS(auth_bp, resources={r"/api/*": {"origins": [frontend_origin]}}, supports_credentials=True)
else:
    dev_origins = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"]
    CORS(auth_bp, resources={r"/api/*": {"origins": dev_origins}}, supports_credentials=True)


@auth_bp.route("/register", methods=["POST"])
def register():
    try:
        data = request.get_json() or {}
        validated = _auth_schema.load(data)

        name = validated["name"]
        email = validated["email"]
        password = validated["password"]
        role = validated.get("role", "student")

        # ensure email is unique across both students and staff
        if db.students.find_one({"email": email}) or db.staff.find_one({"email": email}):
            return jsonify({"error": "User already exists"}), 400

        hashed_pw = generate_password_hash(password)
        now = datetime.now(timezone.utc)

        if role == 'staff':
            # staff-specific fields (use validated values when present)
            staff_doc = {
                "name": name,
                "email": email,
                "password": hashed_pw,
                "department": validated.get('department'),
                "contact": validated.get('contact'),
                "role": 'staff',
                "created_at": now
            }
            res = db.staff.insert_one(staff_doc)
        else:
            # default to student
            student_doc = {
                "name": name,
                "email": email,
                "password": hashed_pw,
                "age": validated.get('age'),
                "department": validated.get('department'),
                "year": validated.get('year'),
                "phone": validated.get('phone'),
                "address": validated.get('address'),
                "role": 'student',
                "created_at": now
            }
            res = db.students.insert_one(student_doc)

        return jsonify({"message": "Registration successful", "user_id": str(res.inserted_id)}), 201
    except ValidationError as ve:
        return jsonify({"error": "Validation failed", "details": ve.messages}), 400
    except Exception as e:
        return jsonify({"error": "Registration failed", "details": str(e)}), 500


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    email = data.get("email")
    password = data.get("password")

    if not email or not password:
        return jsonify({"error": "email and password are required"}), 400

    # try students, then staff
    user = db.students.find_one({"email": email})
    if not user:
        user = db.staff.find_one({"email": email})

    if not user or not check_password_hash(user["password"], password):
        return jsonify({"error": "Invalid credentials"}), 401

    secret = os.getenv("JWT_SECRET")
    if not secret:
        return jsonify({"error": "Server configuration error: JWT_SECRET is not set"}), 500

    token = jwt.encode({
        "user_id": str(user["_id"]),
        "email": user["email"],
        "role": user.get("role", "student"),
        "name": user.get("name"),
        "exp": datetime.now(timezone.utc) + timedelta(hours=12)
    }, secret, algorithm="HS256")

    # PyJWT may return bytes on some versions; ensure string
    if isinstance(token, bytes):
        token = token.decode('utf-8')

    return jsonify({
        "token": token,
        "user": {"user_id": str(user["_id"]), "email": user["email"], "role": user.get("role", "student"), "name": user.get("name")}
    })



@auth_bp.route('/me', methods=['GET'])
def me():
    # Return the authenticated user's profile. Expects Authorization: Bearer <token>
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return jsonify({'error': 'Authorization header missing'}), 401
    token = auth_header.split(' ', 1)[1]
    secret = os.getenv('JWT_SECRET')
    if not secret:
        return jsonify({'error': 'Server configuration error: JWT_SECRET is not set'}), 500
    try:
        payload = jwt.decode(token, secret, algorithms=['HS256'])
    except jwt.ExpiredSignatureError:
        return jsonify({'error': 'Token expired'}), 401
    except Exception as e:
        return jsonify({'error': 'Invalid token', 'details': str(e)}), 401

    user_id = payload.get('user_id')
    if not user_id:
        return jsonify({'error': 'Invalid token payload'}), 401

    # try to find user in students then staff by id
    try:
        obj_id = ObjectId(user_id)
        user = db.students.find_one({'_id': obj_id}) or db.staff.find_one({'_id': obj_id})
    except Exception:
        user = db.students.find_one({'_id': user_id}) or db.staff.find_one({'_id': user_id})

    if not user:
        return jsonify({'error': 'User not found'}), 404

    # Hide sensitive fields
    user_profile = {
        'user_id': str(user['_id']),
        'name': user.get('name'),
        'email': user.get('email'),
        'role': user.get('role', 'student'),
        'department': user.get('department'),
        'phone': user.get('phone') or user.get('contact'),
        'address': user.get('address'),
        'designation': user.get('designation'),
        'created_at': to_rfc3339(user.get('created_at')) if user.get('created_at') else None
    }
    return jsonify({'user': user_profile}), 200


@auth_bp.route('/me', methods=['PATCH'])
def update_me():
    # Update current authenticated user's profile (non-sensitive fields)
    auth_header = request.headers.get('Authorization', '')
    if not auth_header.startswith('Bearer '):
        return jsonify({'error': 'Authorization header missing'}), 401
    token = auth_header.split(' ', 1)[1]
    secret = os.getenv('JWT_SECRET')
    if not secret:
        return jsonify({'error': 'Server configuration error: JWT_SECRET is not set'}), 500
    try:
        payload = jwt.decode(token, secret, algorithms=['HS256'])
    except jwt.ExpiredSignatureError:
        return jsonify({'error': 'Token expired'}), 401
    except Exception as e:
        return jsonify({'error': 'Invalid token', 'details': str(e)}), 401

    user_id = payload.get('user_id')
    if not user_id:
        return jsonify({'error': 'Invalid token payload'}), 401

    data = request.get_json() or {}
    # allowed updates (including email and password)
    allowed = {'name', 'department', 'phone', 'contact', 'address', 'designation', 'email', 'password'}
    update = {k: v for k, v in data.items() if k in allowed}
    if not update:
        return jsonify({'error': 'No updatable fields provided'}), 400

    # find and update in the correct collection
    try:
        obj_id = ObjectId(user_id)
        student = db.students.find_one({'_id': obj_id})
        staff = db.staff.find_one({'_id': obj_id})
    except Exception:
        student = db.students.find_one({'_id': user_id})
        staff = db.staff.find_one({'_id': user_id})

    target = None
    if student:
        target = db.students
    elif staff:
        target = db.staff
    else:
        return jsonify({'error': 'User not found'}), 404

    try:
        # If password is present, hash it before updating
        if 'password' in update and update['password']:
            update['password'] = generate_password_hash(update['password'])

        # If email is present, ensure uniqueness across users
        if 'email' in update and update['email']:
            new_email = update['email']
            # check for existing email on other users
            other_student = db.students.find_one({'email': new_email})
            other_staff = db.staff.find_one({'email': new_email})
            # determine current user's object id
            current_id = student['_id'] if student else (staff['_id'] if staff else None)
            if other_student and current_id and other_student['_id'] != current_id:
                return jsonify({'error': 'Email already in use'}), 400
            if other_staff and current_id and other_staff['_id'] != current_id:
                return jsonify({'error': 'Email already in use'}), 400

        target.update_one({'_id': student['_id'] if student else staff['_id']}, {'$set': update})
    except Exception as e:
        return jsonify({'error': 'Failed to update profile', 'details': str(e)}), 500

    # Return updated public profile
    user = db.students.find_one({'_id': student['_id']}) if student else db.staff.find_one({'_id': staff['_id']})
    user_profile = {
        'user_id': str(user['_id']),
        'name': user.get('name'),
        'email': user.get('email'),
        'role': user.get('role', 'student'),
        'department': user.get('department'),
        'phone': user.get('phone') or user.get('contact'),
        'address': user.get('address'),
        'designation': user.get('designation'),
        'created_at': to_rfc3339(user.get('created_at')) if user.get('created_at') else None
    }
    return jsonify({'user': user_profile}), 200


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json() or {}
    email = data.get('email')
    if not email:
        return jsonify({'message': 'If that email is registered you will receive reset instructions'}), 200

    # try students then staff
    user = db.students.find_one({'email': email}) or db.staff.find_one({'email': email})
    secret = os.getenv('JWT_SECRET')
    if not secret:
        return jsonify({'error': 'Server configuration error: JWT_SECRET is not set'}), 500

    # Always return success (avoid revealing whether an email exists)
    if not user:
        return jsonify({'message': 'If that email is registered you will receive reset instructions'}), 200

    # Create a short-lived reset token
    token = jwt.encode({
        'user_id': str(user['_id']),
        'purpose': 'pwd_reset',
        'exp': datetime.now(timezone.utc) + timedelta(hours=1)
    }, secret, algorithm='HS256')
    if isinstance(token, bytes):
        token = token.decode('utf-8')

    reset_link = f"{os.getenv('FRONTEND_URL', 'http://localhost:5173')}/reset-password?token={token}"
    # In production you would send the reset_link by email. For dev log it and return it.
    logging.info(f"Password reset link for {email}: {reset_link}")

    return jsonify({'message': 'If that email is registered you will receive reset instructions', 'reset_link': reset_link}), 200


@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json() or {}
    token = data.get('token')
    new_password = data.get('new_password')
    if not token or not new_password:
        return jsonify({'error': 'token and new_password are required'}), 400

    secret = os.getenv('JWT_SECRET')
    if not secret:
        return jsonify({'error': 'Server configuration error: JWT_SECRET is not set'}), 500

    try:
        payload = jwt.decode(token, secret, algorithms=['HS256'])
    except jwt.ExpiredSignatureError:
        return jsonify({'error': 'Reset token has expired'}), 400
    except Exception as e:
        return jsonify({'error': 'Invalid reset token', 'details': str(e)}), 400

    if payload.get('purpose') != 'pwd_reset' or not payload.get('user_id'):
        return jsonify({'error': 'Invalid reset token'}), 400

    user_id = payload['user_id']
    # Try to look up by ObjectId first, otherwise fall back to string id
    try:
        obj_id = ObjectId(user_id)
        user = db.students.find_one({'_id': obj_id}) or db.staff.find_one({'_id': obj_id})
    except Exception:
        user = db.students.find_one({'_id': user_id}) or db.staff.find_one({'_id': user_id})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    hashed = generate_password_hash(new_password)
    # update in the correct collection
    if db.students.find_one({'_id': user['_id']}):
        db.students.update_one({'_id': user['_id']}, {'$set': {'password': hashed}})
    else:
        db.staff.update_one({'_id': user['_id']}, {'$set': {'password': hashed}})
    return jsonify({'message': 'Password has been reset successfully'}), 200
