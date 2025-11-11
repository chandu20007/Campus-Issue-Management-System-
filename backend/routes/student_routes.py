from flask import Blueprint, jsonify, request
from database import db
from bson.objectid import ObjectId
from utils.datetime_utils import to_rfc3339

students_bp = Blueprint('students', __name__)

@students_bp.route('/', methods=['GET'])
def list_students():
    docs = list(db.students.find().sort('created_at', -1))
    result = []
    for d in docs:
        result.append({
            'id': str(d.get('_id')),
            'name': d.get('name'),
            'email': d.get('email'),
            'age': d.get('age'),
            'department': d.get('department'),
            'year': d.get('year'),
            'phone': d.get('phone'),
            'address': d.get('address'),
            'created_at': to_rfc3339(d.get('created_at')) if d.get('created_at') else None
        })
    return jsonify({'students': result}), 200

@students_bp.route('/<id>', methods=['GET'])
def get_student(id):
    try:
        obj_id = ObjectId(id)
        d = db.students.find_one({'_id': obj_id})
    except Exception:
        d = db.students.find_one({'_id': id})
    if not d:
        return jsonify({'error': 'Student not found'}), 404
    return jsonify({'student': {
        'id': str(d.get('_id')),
        'name': d.get('name'),
        'email': d.get('email'),
        'age': d.get('age'),
        'department': d.get('department'),
        'year': d.get('year'),
        'phone': d.get('phone'),
        'address': d.get('address'),
        'created_at': to_rfc3339(d.get('created_at')) if d.get('created_at') else None
    }}), 200
