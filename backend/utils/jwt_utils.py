from functools import wraps
from flask import request, jsonify, g
import jwt, os


def token_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        auth = request.headers.get('Authorization', '')
        if not auth or not auth.startswith('Bearer '):
            return jsonify({'error': 'Authorization header missing'}), 401
        token = auth.split(' ', 1)[1]
        secret = os.getenv('JWT_SECRET')
        if not secret:
            return jsonify({'error': 'Server misconfigured: JWT_SECRET missing'}), 500
        try:
            payload = jwt.decode(token, secret, algorithms=['HS256'])
            # attach to flask.g for downstream handlers
            g.current_user = payload
        except jwt.ExpiredSignatureError:
            return jsonify({'error': 'Token expired'}), 401
        except Exception as e:
            return jsonify({'error': 'Invalid token', 'details': str(e)}), 401
        return f(*args, **kwargs)

    return wrapper


def role_required(allowed_roles):
    def decorator(f):
        @wraps(f)
        def wrapper(*args, **kwargs):
            user = getattr(g, 'current_user', None)
            if not user:
                return jsonify({'error': 'Missing authentication'}), 401
            role = user.get('role')
            if role not in allowed_roles:
                return jsonify({'error': 'Forbidden - insufficient role'}), 403
            return f(*args, **kwargs)

        return wrapper

    return decorator
