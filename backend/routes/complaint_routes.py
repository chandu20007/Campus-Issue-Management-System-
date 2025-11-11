from flask import Blueprint, request, jsonify, g, send_from_directory
from database import db
from datetime import datetime, timezone
from bson import ObjectId
from schemas import ComplaintSchema
from utils.jwt_utils import token_required, role_required
from utils.datetime_utils import to_rfc3339
import uuid
import re
import os
from werkzeug.utils import secure_filename

_complaint_schema = ComplaintSchema()

complaint_bp = Blueprint("complaint", __name__)

# upload storage for progress media (images/videos)
_BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
_UPLOAD_DIR = os.path.join(_BASE_DIR, 'uploads', 'progress')
os.makedirs(_UPLOAD_DIR, exist_ok=True)

ALLOWED_EXT = { 'png', 'jpg', 'jpeg', 'gif', 'mp4', 'mov', 'webm', 'avi', 'mkv' }


def _extract_voter_id_from_request():
    """Return a best-effort voter identifier from the current request.
    Preference: g.current_user payload (if token_required used), otherwise
    attempt to decode Authorization header JWT to extract user_id/sub/email.
    Returns None if not available or invalid.
    """
    try:
        # prefer flask.g current_user when available
        user = getattr(g, 'current_user', None)
        if user:
            return user.get('user_id') or user.get('sub') or user.get('email')
    except Exception:
        pass
    # fallback: try to parse Authorization header
    auth = request.headers.get('Authorization', '')
    if auth and auth.startswith('Bearer '):
        try:
            token = auth.split(' ', 1)[1]
            import os, jwt
            secret = os.getenv('JWT_SECRET')
            if secret:
                payload = jwt.decode(token, secret, algorithms=['HS256'])
                return payload.get('user_id') or payload.get('sub') or payload.get('email')
        except Exception:
            return None
    return None


@complaint_bp.route("/create", methods=["POST"])
def create_complaint():
    """Create a new complaint.

    Accepts: user_id (required), title (required), description (required),
    optional: department (or ai_category), priority
    Returns: created complaint object (with _id as string)
    """
    try:
        data = request.get_json() or {}
        user_id = data.get("user_id")
        title = data.get("title")
        description = data.get("description")

        if not user_id or not title or not description:
            return jsonify({"error": "user_id, title and description are required"}), 400

        # Only accept AI-provided classification hints for these fields.
        department = data.get("ai_department") or data.get("ai_category")
        priority = data.get("ai_priority")

        # Enrich complaint with reporter information when possible and enforce students-only creation
        reporter_name = None
        reporter_email = None
        reporter_role = None
        found_in_students = False
        try:
            # try ObjectId lookup and search students then staff collections
            lookup_source = 'none'
            try:
                qid = ObjectId(user_id)
                student = db.students.find_one({"_id": qid})
                staff = None if student else db.staff.find_one({"_id": qid})
                lookup_source = 'students:ObjectId' if student else ('staff:ObjectId' if staff else lookup_source)
            except Exception:
                student = db.students.find_one({"_id": user_id})
                staff = None if student else db.staff.find_one({"_id": user_id})
                lookup_source = 'students:string' if student else ('staff:string' if staff else lookup_source)

            user = student or staff
            if student:
                found_in_students = True
            if user:
                reporter_name = user.get('name')
                reporter_email = user.get('email')
                reporter_role = user.get('role', 'student')
            # temporary debug log to help verify lookup source during testing
            print(f"[DEBUG] complaint create lookup for user_id={user_id} -> found={bool(user)} source={lookup_source} student={found_in_students}")
        except Exception:
            # fail silently — enrichment is best-effort
            user = None

        # Enforce that only students can raise complaints
        if not found_in_students:
            return jsonify({"error": "Only students are allowed to raise complaints"}), 403

    # Do NOT auto-fill department/priority from heuristics — we only store AI hints.
        now = datetime.now(timezone.utc)
        # If priority wasn't provided by AI, default to Medium (but do not infer it otherwise)
        if not priority:
            priority = 'Medium'
        # Note: summary handling removed — we no longer store or accept complaint summaries.

        complaint = {
            "user_id": user_id,
            "title": title,
            "description": description,
            "department": department,
            "priority": priority,
            "reporter_name": reporter_name,
            "reporter_email": reporter_email,
            "reporter_role": reporter_role,
            # generate a short human-friendly reference id for students
            "reference_id": f"CMP-{uuid.uuid4().hex[:8].upper()}",
            "status": "Pending",
            # initialize votes tracking
            "votes": 0,
            "voters": [],
            "created_at": now,
            "updated_at": now,
        }

        res = db.complaints.insert_one(complaint)
        # Return the created complaint (with string _id)
        complaint["_id"] = str(res.inserted_id)
        # Convert datetimes to RFC3339 for JSON safety
        complaint["created_at"] = to_rfc3339(complaint["created_at"])
        complaint["updated_at"] = to_rfc3339(complaint["updated_at"])

        return jsonify(complaint), 201

    except Exception as e:
        return jsonify({"error": "Failed to create complaint", "details": str(e)}), 500


@complaint_bp.route("/all", methods=["GET"])
def get_all_complaints():
    try:
        # Try to detect authenticated user (optional) so we can mark which complaints
        # the current user has already voted on. This is best-effort: if no valid
        # Authorization header is optional. If present we attempt to decode it so
        # two things are possible:
        # 1) mark `voted` per complaint for the caller, and
        # 2) if the caller is a staff member with a `department` claim, restrict
        #    the returned complaints to that department (server-side enforcement).
        auth = request.headers.get('Authorization', '')
        voter_id = None
        staff_department = None
        try:
            if auth and auth.startswith('Bearer '):
                token = auth.split(' ', 1)[1]
                import os, jwt
                secret = os.getenv('JWT_SECRET')
                if secret:
                    payload = jwt.decode(token, secret, algorithms=['HS256'])
                    voter_id = payload.get('user_id') or payload.get('sub') or payload.get('email')
                    # if the requester is staff, capture their department for filtering
                    if payload.get('role') == 'staff':
                        staff_department = payload.get('department')
                        # if department claim is missing in token, try to lookup staff record
                        if not staff_department and voter_id:
                            try:
                                # attempt to find staff by ObjectId first, then by string id or email
                                try:
                                    sid = ObjectId(voter_id)
                                    staff_doc = db.staff.find_one({'_id': sid})
                                except Exception:
                                    staff_doc = db.staff.find_one({'_id': voter_id}) or db.staff.find_one({'email': voter_id})
                                if staff_doc:
                                    staff_department = staff_doc.get('department')
                            except Exception:
                                staff_department = None
        except Exception:
            voter_id = None

        # Build DB query: if staff_department is set, restrict results to that department
        query = {}
        if staff_department:
            # case-insensitive exact match
            query['department'] = {'$regex': f'^{re.escape(staff_department)}$', '$options': 'i'}

        complaints = list(db.complaints.find(query))
        for c in complaints:
            c["_id"] = str(c["_id"])
            # Convert datetimes to ISO strings if present
            c["created_at"] = to_rfc3339(c.get("created_at"))
            c["updated_at"] = to_rfc3339(c.get("updated_at"))
            # ensure votes field is present
            c["votes"] = int(c.get("votes", 0) or 0)
            # determine whether the current requester has voted (best-effort)
            if voter_id:
                c["voted"] = voter_id in (c.get('voters') or [])
            else:
                c["voted"] = False
            # do not expose the full voters array in the API response
            c.pop('voters', None)
            # keep reference_id if present
            if c.get("reference_id"):
                c["reference_id"] = c.get("reference_id")
        return jsonify(complaints)
    except Exception as e:
        return jsonify({"error": "Failed to fetch complaints", "details": str(e)}), 500



@complaint_bp.route("/<complaint_id>", methods=["GET"])
def get_complaint(complaint_id):
    try:
        # Validate id format
        try:
            query_id = ObjectId(complaint_id)
        except Exception:
            # Allow string ids if they were stored as strings in tests
            query_id = complaint_id

        complaint = db.complaints.find_one({"_id": query_id})
        if not complaint:
            return jsonify({"message": "Complaint not found"}), 404
        complaint["_id"] = str(complaint["_id"])
        complaint["created_at"] = to_rfc3339(complaint.get("created_at"))
        complaint["updated_at"] = to_rfc3339(complaint.get("updated_at"))
        if complaint.get("resolved_at"):
            complaint["resolved_at"] = to_rfc3339(complaint.get("resolved_at"))
        if complaint.get("reference_id"):
            complaint["reference_id"] = complaint.get("reference_id")
        # normalize votes and avoid exposing voters; also supply voted boolean when possible
        complaint["votes"] = int(complaint.get("votes", 0) or 0)
        voter_id = _extract_voter_id_from_request()
        complaint["voted"] = False
        if voter_id:
            complaint["voted"] = voter_id in (complaint.get('voters') or [])
        complaint.pop('voters', None)
        return jsonify(complaint)
    except Exception as e:
        return jsonify({"error": "Failed to fetch complaint", "details": str(e)}), 500



@complaint_bp.route("/<complaint_id>/status", methods=["PUT"])
@token_required
@role_required(["staff", "admin"])
def update_status(complaint_id):
    """Update the status of a complaint."""
    try:
        data = request.get_json() or {}
        status = data.get("status")

        allowed = {"Pending", "In Progress", "Resolved", "Closed", "Rejected"}
        if not status or status not in allowed:
            return jsonify({"error": f"Invalid status. Allowed: {sorted(list(allowed))}"}), 400

        # Try to use ObjectId where possible
        try:
            query_id = ObjectId(complaint_id)
        except Exception:
            query_id = complaint_id

        now = datetime.now(timezone.utc)
        update_doc = {"status": status, "updated_at": now}
        if status == "Resolved":
            update_doc["resolved_at"] = now

        # capture previous status for audit
        prev = db.complaints.find_one({"_id": query_id})
        prev_status = prev.get("status") if prev else None

        res = db.complaints.update_one({"_id": query_id}, {"$set": update_doc})
        # fetch updated complaint
        complaint = db.complaints.find_one({"_id": query_id})
        if not complaint:
            return jsonify({"message": "Complaint not found"}), 404
        complaint["_id"] = str(complaint["_id"])
        complaint["created_at"] = to_rfc3339(complaint.get("created_at"))
        complaint["updated_at"] = to_rfc3339(complaint.get("updated_at"))
        if complaint.get("resolved_at"):
            complaint["resolved_at"] = to_rfc3339(complaint.get("resolved_at"))
        # append activity log for audit
        try:
            user_id = g.current_user.get('user_id') or g.current_user.get('email')
            activity = {
                "user_id": user_id,
                "action": "status_change",
                "complaint_id": complaint_id,
                "details": f"{prev_status} -> {status}",
                "timestamp": now,
            }
            db.activities.insert_one(activity)
        except Exception:
            # don't fail the request if audit logging fails
            pass
        return jsonify(complaint)
    except Exception as e:
        return jsonify({"error": "Failed to update status", "details": str(e)}), 500


@complaint_bp.route('/mine', methods=['GET'])
@token_required
def my_complaints():
    """Return complaints created by the authenticated user."""
    try:
        user = getattr(g, 'current_user', {})
        # prefer user id if present, otherwise match by email
        user_id = user.get('user_id') or user.get('sub')
        user_email = user.get('email')
        query = {"$or": []}
        if user_id:
            # some records may store user_id as string or ObjectId
            try:
                query["$or"].append({"user_id": ObjectId(user_id)})
            except Exception:
                query["$or"].append({"user_id": user_id})
        if user_email:
            query["$or"].append({"reporter_email": user_email})
        if not query["$or"]:
            return jsonify([])
        complaints = list(db.complaints.find(query))
        voter_id = _extract_voter_id_from_request()
        for c in complaints:
            c["_id"] = str(c["_id"])
            c["created_at"] = to_rfc3339(c.get("created_at"))
            c["updated_at"] = to_rfc3339(c.get("updated_at"))
            if c.get("resolved_at"):
                c["resolved_at"] = to_rfc3339(c.get("resolved_at"))
            # normalize votes and avoid exposing voters
            c["votes"] = int(c.get("votes", 0) or 0)
            c["voted"] = voter_id in (c.get('voters') or []) if voter_id else False
            c.pop('voters', None)
        return jsonify(complaints)
    except Exception as e:
        return jsonify({'error': 'Failed to fetch user complaints', 'details': str(e)}), 500


@complaint_bp.route('/<complaint_id>/vote', methods=['POST'])
@token_required
@role_required(['student'])
def vote_complaint(complaint_id):
    """Allow a student to vote for a complaint (increment vote count)."""
    try:
        try:
            query_id = ObjectId(complaint_id)
        except Exception:
            query_id = complaint_id
        # identify voting user from token payload set by token_required decorator
        user = getattr(g, 'current_user', {}) or {}
        voter_id = user.get('user_id') or user.get('sub') or user.get('email')
        if not voter_id:
            return jsonify({'error': 'Unable to identify voter'}), 401

        # fetch complaint to check current voter set
        complaint = db.complaints.find_one({'_id': query_id})
        if not complaint:
            return jsonify({'error': 'Complaint not found'}), 404

        now = datetime.now(timezone.utc)
        current_voters = complaint.get('voters') or []
        if voter_id in current_voters:
            # user already voted -> remove vote
            db.complaints.update_one(
                {'_id': query_id},
                {'$pull': {'voters': voter_id}, '$inc': {'votes': -1}, '$set': {'updated_at': now}}
            )
            voted = False
        else:
            # add user's vote
            db.complaints.update_one(
                {'_id': query_id},
                {'$addToSet': {'voters': voter_id}, '$inc': {'votes': 1}, '$set': {'updated_at': now}}
            )
            voted = True

        # fetch updated complaint
        res = db.complaints.find_one({'_id': query_id})
        if not res:
            return jsonify({'error': 'Complaint not found'}), 404
        # Normalize id and dates
        res['_id'] = str(res['_id'])
        res['created_at'] = to_rfc3339(res.get('created_at'))
        res['updated_at'] = to_rfc3339(res.get('updated_at'))
        # ensure votes is non-negative
        res['votes'] = max(0, int(res.get('votes', 0) or 0))
        # Do not expose full voters list; include voted boolean for the caller
        res.pop('voters', None)
        return jsonify({'voted': voted, 'votes': res['votes'], 'complaint': res}), 200
    except Exception as e:
        return jsonify({'error': 'Failed to vote', 'details': str(e)}), 500



@complaint_bp.route('/<complaint_id>/progress', methods=['POST'])
@token_required
@role_required(['staff'])
def add_progress(complaint_id):
    """Allow staff to upload images/videos and an optional note as a progress update for a complaint.
    Accepts multipart/form-data with 'files' (one or more) and optional 'note'.
    Returns the created progress entry.
    """
    try:
        try:
            query_id = ObjectId(complaint_id)
        except Exception:
            query_id = complaint_id

        complaint = db.complaints.find_one({'_id': query_id})
        if not complaint:
            return jsonify({'error': 'Complaint not found'}), 404

        # gather files
        files = request.files.getlist('files') or []
        note = (request.form.get('note') or '').strip()
        uploader = getattr(g, 'current_user', {}) or {}
        uploader_id = uploader.get('user_id') or uploader.get('sub') or uploader.get('email')
        uploader_name = uploader.get('name') or uploader.get('email') or 'staff'

        saved_files = []
        now = datetime.now(timezone.utc)
        for f in files:
            filename = f.filename or ''
            if not filename:
                continue
            ext = filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''
            if ext not in ALLOWED_EXT:
                # skip unsupported file types
                continue
            safe = secure_filename(filename)
            unique = f"{uuid.uuid4().hex}_{safe}"
            path = os.path.join(_UPLOAD_DIR, unique)
            f.save(path)
            file_url = f"/api/complaints/uploads/progress/{unique}"
            saved_files.append({ 'filename': unique, 'url': file_url, 'mimetype': f.mimetype })

        entry = {
            'uploader_id': uploader_id,
            'uploader_name': uploader_name,
            'timestamp': now,
            'note': note,
            'files': saved_files,
        }

        # append to complaint.progress array
        db.complaints.update_one({'_id': query_id}, {'$push': {'progress': entry}, '$set': {'updated_at': now}})

        # convert timestamps for response
        entry['timestamp'] = to_rfc3339(entry['timestamp'])
        return jsonify({'message': 'Progress added', 'entry': entry}), 201
    except Exception as e:
        return jsonify({'error': 'Failed to add progress', 'details': str(e)}), 500


@complaint_bp.route('/<complaint_id>/progress', methods=['GET'])
@token_required
def get_progress(complaint_id):
    """Return list of progress entries for the complaint."""
    try:
        try:
            query_id = ObjectId(complaint_id)
        except Exception:
            query_id = complaint_id
        complaint = db.complaints.find_one({'_id': query_id})
        if not complaint:
            return jsonify({'error': 'Complaint not found'}), 404
        progress = complaint.get('progress') or []
        # normalize timestamps and ensure file urls present
        for p in progress:
            if p.get('timestamp'):
                p['timestamp'] = to_rfc3339(p['timestamp'])
            for f in p.get('files', []):
                # ensure url is absolute-ish (frontend uses API base)
                if not f.get('url'):
                    f['url'] = ''
        return jsonify(progress)
    except Exception as e:
        return jsonify({'error': 'Failed to fetch progress', 'details': str(e)}), 500


@complaint_bp.route('/uploads/progress/<filename>', methods=['GET'])
def serve_progress_file(filename):
    try:
        return send_from_directory(_UPLOAD_DIR, filename, as_attachment=False)
    except Exception as e:
        return jsonify({'error': 'Failed to serve file', 'details': str(e)}), 404


@complaint_bp.route('/ref/<reference_id>', methods=['GET'])
def get_by_reference(reference_id):
    """Fetch a complaint by its human-readable reference_id."""
    try:
        complaint = db.complaints.find_one({"reference_id": reference_id})
        if not complaint:
            return jsonify({"message": "Complaint not found"}), 404
        complaint["_id"] = str(complaint["_id"])
        complaint["created_at"] = to_rfc3339(complaint.get("created_at"))
        complaint["updated_at"] = to_rfc3339(complaint.get("updated_at"))
        if complaint.get("resolved_at"):
            complaint["resolved_at"] = to_rfc3339(complaint.get("resolved_at"))
        if complaint.get("reference_id"):
            complaint["reference_id"] = complaint.get("reference_id")
        # normalize votes and avoid exposing voters
        complaint["votes"] = int(complaint.get("votes", 0) or 0)
        complaint.pop('voters', None)
        return jsonify(complaint)
    except Exception as e:
        return jsonify({"error": "Failed to fetch complaint by reference", "details": str(e)}), 500


@complaint_bp.route('/progress/all', methods=['GET'])
def get_all_progress():
    """Return aggregated progress entries across all complaints.

    Each entry includes complaint metadata (id, title, reference_id, reporter)
    and the progress entry (uploader, timestamp, note, files).
    This endpoint is intentionally public so students can view all progress updates.
    """
    try:
        cursor = db.complaints.find({'progress': {'$exists': True, '$ne': []}})
        aggregated = []
        for c in cursor:
            comp_id = str(c.get('_id'))
            title = c.get('title')
            reference_id = c.get('reference_id')
            reporter_name = c.get('reporter_name') or c.get('reporter_email')
            for p in (c.get('progress') or []):
                # preserve original timestamp for sorting if possible
                orig_ts = p.get('timestamp')
                entry = {
                    'complaint_id': comp_id,
                    'title': title,
                    'reference_id': reference_id,
                    'reporter_name': reporter_name,
                    'uploader_id': p.get('uploader_id'),
                    'uploader_name': p.get('uploader_name'),
                    'timestamp': to_rfc3339(orig_ts) if orig_ts else None,
                    'note': p.get('note'),
                    'files': p.get('files', []),
                    '_ts': orig_ts,
                }
                aggregated.append(entry)

        # sort by timestamp desc (entries without ts go to the end)
        try:
            aggregated.sort(key=lambda e: e.get('_ts') or datetime(1970, 1, 1, tzinfo=timezone.utc), reverse=True)
        except Exception:
            pass

        # drop internal _ts field before returning
        for e in aggregated:
            e.pop('_ts', None)

        return jsonify(aggregated)
    except Exception as e:
        return jsonify({'error': 'Failed to fetch progress entries', 'details': str(e)}), 500
