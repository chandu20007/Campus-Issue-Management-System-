# Campus Complaint Issue Managenent System (CMS)

This repository contains a Flask backend and a React + Vite frontend for a campus complaint management system. It supports complaint submission, staff progress updates (media + notes), voting, authentication, and basic admin utilities.

This README summarizes how to run the app locally and the recent project updates made in this workspace.

## Quick start (development)

Prerequisites
- Python 3.8+ (virtualenv recommended)
- Node.js 16+
- MongoDB running locally (or set `MONGO_URI` / connection env vars)

1) Backend

```powershell
cd d:\PROJECTS\cms\backend
# create and activate virtualenv if desired
pip install -r requirements.txt
# Copy .env.example to .env and set required env vars (JWT_SECRET is required)
# Example .env entries:
# JWT_SECRET=your_jwt_secret
# FRONTEND_URL=http://localhost:3000
python app.py
```

By default the backend listens on port 5000. The app enforces that `JWT_SECRET` is set before starting (safety for auth).

2) Frontend

```powershell
cd d:\PROJECTS\cms\frontend
npm install
# Optionally copy .env.example to .env and adjust values
npm start
```

The frontend dev server runs on http://localhost:3000 and the frontend expects the API at `http://localhost:5000/api` (see `frontend/src/services/api.js`).

## Key features (current)
- Submit complaints with title and description
- ai categorize the complaints like which  department it belongs to and set the priority for the complaints( Low , Medium , High).
- Staff-only "Progress" feature: staff can upload images/videos and notes as proof of progress; these entries are visible to students for their complaints.
- Voting on complaints (voters array is stored internally; the API returns a `voted` boolean for the current user to avoid exposing voter lists).
- JWT-based authentication and role checks (student/staff).
- File uploads (stored locally at `backend/uploads/progress/` and served via a simple media route).

## File uploads
- Progress media are saved to `backend/uploads/progress/` and served by the API. This setup is intentionally simple (local disk). For production, consider using cloud storage (S3, Azure Blob) and validating file sizes and types.

## Tests
- There is a small backend test suite under `backend/tests/` (pytest). Tests are valuable and recommended to keep.
- Common pytest issue: if you see `ModuleNotFoundError: No module named 'app'` when running tests from the repository root, run pytest from the `backend` folder or set `PYTHONPATH` so `backend` is importable.

Run tests from backend folder:
```powershell
cd d:\PROJECTS\cms\backend
python -m pytest -q
```

If you prefer to run from repo root, set `PYTHONPATH` first:
```powershell
$env:PYTHONPATH = "${PWD}\cms\backend"
python -m pytest -q
```
