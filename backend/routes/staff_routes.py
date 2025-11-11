from flask import Blueprint, jsonify, request
from database import db
from bson.objectid import ObjectId
from utils.datetime_utils import to_rfc3339

staff_bp = Blueprint('staff', __name__)

@staff_bp.route('/', methods=['GET'])
def list_staff():
    docs = list(db.staff.find().sort('created_at', -1))
    result = []
    for d in docs:
        result.append({
            'id': str(d.get('_id')),
            'name': d.get('name'),
            'email': d.get('email'),
            'department': d.get('department'),
            'contact': d.get('contact'),
            'created_at': to_rfc3339(d.get('created_at')) if d.get('created_at') else None
        })
    return jsonify({'staff': result}), 200

@staff_bp.route('/<id>', methods=['GET'])
def get_staff(id):
    try:
        obj_id = ObjectId(id)
        d = db.staff.find_one({'_id': obj_id})
    except Exception:
        d = db.staff.find_one({'_id': id})
    if not d:
        return jsonify({'error': 'Staff not found'}), 404
    return jsonify({'staff': {
        'id': str(d.get('_id')),
        'name': d.get('name'),
        'email': d.get('email'),
        'department': d.get('department'),
        'contact': d.get('contact'),
        'created_at': to_rfc3339(d.get('created_at')) if d.get('created_at') else None
    }}), 200
