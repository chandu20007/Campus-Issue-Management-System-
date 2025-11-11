from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
import os
import sys

load_dotenv()

app = Flask(__name__)

# Configure CORS: use FRONTEND_URL env var to restrict origins in production
frontend_origin = os.getenv("FRONTEND_URL")
if frontend_origin:
    # Production: only allow the configured frontend origin
    CORS(app, resources={r"/api/*": {"origins": [frontend_origin]}}, supports_credentials=True)
else:
    # Development fallback: allow the common local dev origin(s) used by Vite and CRA
    dev_origins = ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"]
    print("[WARN] FRONTEND_URL not set; CORS allowing local dev origins:", dev_origins)
    CORS(app, resources={r"/api/*": {"origins": dev_origins}}, supports_credentials=True)

# Ensure JWT secret is set at startup to avoid runtime errors
if not os.getenv("JWT_SECRET"):
    print("[ERROR] JWT_SECRET environment variable is not set. Create a .env file with JWT_SECRET=your_secret and restart.")
    # Exit so developer notices and doesn't run with broken auth
    sys.exit(1)

from routes.auth_routes import auth_bp
from routes.complaint_routes import complaint_bp
from routes.department_routes import department_bp
from routes.feedback_routes import feedback_bp
from routes.notification_routes import notification_bp
from routes.activity_routes import activity_bp
from routes.support_routes import support_bp
from routes.student_routes import students_bp
from routes.staff_routes import staff_bp


app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(complaint_bp, url_prefix="/api/complaints")
app.register_blueprint(department_bp, url_prefix="/api/departments")
app.register_blueprint(feedback_bp, url_prefix="/api/feedback")
app.register_blueprint(notification_bp, url_prefix="/api/notifications")
app.register_blueprint(activity_bp, url_prefix="/api/activities")
app.register_blueprint(support_bp, url_prefix="/api/support")
app.register_blueprint(students_bp, url_prefix="/api/students")
app.register_blueprint(staff_bp, url_prefix="/api/staff")


@app.route("/")
def home():
    return {"message": "Campus Complaint System Backend is Running"}

if __name__ == "__main__":
    # Use environment PORT if provided (helpful for some hosts)
    port = int(os.getenv("PORT", 5000))
    debug = os.getenv("FLASK_DEBUG", "True").lower() in ("1", "true", "yes")
    # On Windows the Werkzeug reloader sometimes raises OSError ([WinError 10038])
    # when using the threaded reloader. Disable the automatic reloader to avoid
    # that problem during local development; restart the server manually after code changes.
    use_reloader = False
    app.run(debug=debug, port=port, use_reloader=use_reloader)
