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
- Submit complaints with title, description, department, and priority.
- Staff-only "Progress" feature: staff can upload images/videos and notes as proof of progress; these entries are visible to students for their complaints.
- Voting on complaints (voters array is stored internally; the API returns a `voted` boolean for the current user to avoid exposing voter lists).
- JWT-based authentication and role checks (student/staff).
- File uploads (stored locally at `backend/uploads/progress/` and served via a simple media route).

## Recent important changes (2025-11-10 / 2025-11-11)
- Removed the AI-generated `summary` field end-to-end — the backend/schema and frontend no longer accept or return `summary`.
- Implemented the staff Progress feature (upload/list/serve progress entries).
- Made progress entries visible to students (per-complaint and aggregated view).
- Improved auth startup gating (prevents premature redirect-to-login on refresh).
- Cleaned up several one-off migration and maintenance scripts: moved them to `backend/archive/` and replaced active copies with small stubs to prevent accidental runs. See `backend/archive/` for archived originals.

## File uploads
- Progress media are saved to `backend/uploads/progress/` and served by the API. This setup is intentionally simple (local disk). For production, consider using cloud storage (S3, Azure Blob) and validating file sizes and types.

## Migrations & maintenance scripts
- Previously used one-off scripts (migrations and backfills) were present under `backend/migrations` and `backend/scripts`. Those were archived to `backend/archive/` during cleanup (2025-11-11). The active locations contain small stubs that point to the archive.
- Keeping archived copies preserves auditability and lets you re-run or inspect transformations if needed.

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

## Development notes & recommendations
- Keep `JWT_SECRET` out of source control and set it in env for dev or CI.
- Add `.gitignore` entries for `__pycache__/` and `.pytest_cache/` (they are not required in Git).
- For production deployments, replace local file storage with a managed object store and add file-size limits and virus scanning for uploads.

## Files/areas changed recently (quick reference)
- Backend
  - `backend/routes/complaint_routes.py` — removed summary handling, added progress endpoints (POST/GET `/complaints/:id/progress`), aggregated progress endpoint, vote handling changes.
  - `backend/models/complaint_model.py` — summary field removed from schema.
  - `backend/uploads/` — new folder for progress media (local storage).
  - `backend/migrations/*` and `backend/scripts/*` — moved to `backend/archive/` (archival of one-off scripts).
- Frontend
  - `frontend/src/pages/Progress.jsx` — staff upload UI and aggregated view for students; auto-refresh after upload.
  - `frontend/src/pages/Profile.jsx` — student profile now shows per-complaint progress in requested order (staff name, complaint title, media, note); removed "Raised by" display per UX request.
  - `frontend/src/components/Navbar.jsx` — Progress navigation visible to authenticated users.
  - `frontend/src/services/aiCategorizer.js` — updated to no longer request/return `summary` (categorization only).

## Changelog
- 2025-11-10: Removed `summary` field and updated create/categorizer flows.
- 2025-11-11: Progress feature implemented; migration/scripts archived and README updated.

---

If you'd like, I can:
- Run the backend test suite and fix import issues so pytest runs from the repo root.
- Add `.gitignore` entries and commit them.
- Create a short `backend/migrations/README.md` describing the archived scripts and how/when to run preserved migrations.

Tell me which of the above you want next and I'll implement it.
