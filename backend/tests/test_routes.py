import os
import json
import pytest

# Ensure JWT_SECRET for importing the app
os.environ.setdefault("JWT_SECRET", "testsecret")

from app import app


class FakeCollection:
    def __init__(self):
        self._data = {}
        self._counter = 1

    def insert_one(self, doc):
        _id = str(self._counter)
        self._counter += 1
        doc_copy = dict(doc)
        doc_copy["_id"] = _id
        self._data[_id] = doc_copy
        class Res: pass
        res = Res()
        res.inserted_id = _id
        return res

    def find(self):
        return list(self._data.values())

    def find_one(self, query):
        # support lookup by _id or complaint_id
        if "_id" in query:
            q = query["_id"]
            return self._data.get(str(q))
        if "complaint_id" in query:
            for v in self._data.values():
                if v.get("complaint_id") == query["complaint_id"]:
                    return v
        if "email" in query:
            for v in self._data.values():
                if v.get("email") == query["email"]:
                    return v
        return None

    def update_one(self, query, update):
        _id = query.get("_id")
        if _id and str(_id) in self._data:
            for k, v in update.get("$set", {}).items():
                self._data[str(_id)][k] = v
            return True
        return False


class FakeDB:
    def __init__(self):
        self.complaints = FakeCollection()
        self.feedbacks = FakeCollection()
        self.users = FakeCollection()


@pytest.fixture(autouse=True)
def fake_db(monkeypatch):
    """Replace the real db with a fake in-memory DB for tests."""
    import database
    fake = FakeDB()
    monkeypatch.setattr(database, 'db', fake)
    yield


def test_create_and_get_complaint(client=None):
    client = app.test_client()
    payload = {
        "user_id": "user1",
        "title": "Test complaint",
        "description": "Something is broken",
        "category": "Maintenance",
        "priority": "High",
    }

    res = client.post('/api/complaints/create', data=json.dumps(payload), content_type='application/json')
    assert res.status_code == 201
    data = res.get_json()
    assert data["title"] == payload["title"]
    complaint_id = data["_id"]

    # fetch by id
    res2 = client.get(f'/api/complaints/{complaint_id}')
    assert res2.status_code == 200
    data2 = res2.get_json()
    assert data2["_id"] == complaint_id


def test_feedback_flow():
    client = app.test_client()

    # create a complaint first
    payload = {"user_id": "u1", "title": "T", "description": "Desc"}
    res = client.post('/api/complaints/create', data=json.dumps(payload), content_type='application/json')
    complaint = res.get_json()
    cid = complaint["_id"]

    fb = {"complaint_id": cid, "user_id": "u1", "rating": 4, "comment": "Good"}
    res2 = client.post('/api/feedback/create', data=json.dumps(fb), content_type='application/json')
    assert res2.status_code == 201
    fbobj = res2.get_json()
    assert fbobj["rating"] == 4

    # fetching feedback for complaint
    res3 = client.get(f'/api/feedback/complaint/{cid}')
    assert res3.status_code == 200
    data = res3.get_json()
    assert data["complaint_id"] == cid
