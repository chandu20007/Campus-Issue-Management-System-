from flask import Blueprint, request, jsonify
from database import db
from datetime import datetime, timezone
import os
import smtplib
from email.message import EmailMessage
from utils.datetime_utils import to_rfc3339

support_bp = Blueprint('support', __name__)


@support_bp.route('/contact', methods=['POST'])
def contact_support():
    try:
        data = request.get_json() or {}
        name = data.get('name') or ''
        email = data.get('email') or ''
        subject = data.get('subject') or 'Support Request'
        message = data.get('message') or ''

        now = datetime.now(timezone.utc)
        ticket = {
            'name': name,
            'email': email,
            'subject': subject,
            'message': message,
            'status': 'open',
            'created_at': now,
        }
        res = db.support_tickets.insert_one(ticket)
        ticket['_id'] = str(res.inserted_id)
        ticket['created_at'] = to_rfc3339(ticket['created_at'])

        # Try to send email notification if SMTP configured
        smtp_host = os.getenv('SMTP_HOST')
        smtp_port = int(os.getenv('SMTP_PORT', '0') or 0)
        smtp_user = os.getenv('SMTP_USER')
        smtp_pass = os.getenv('SMTP_PASS')
        support_recipient = os.getenv('SUPPORT_EMAIL', 'support@campus.example')

        if smtp_host and smtp_port and smtp_user and smtp_pass:
            try:
                msg = EmailMessage()
                msg['Subject'] = f"[Support] {subject}"
                msg['From'] = smtp_user
                msg['To'] = support_recipient
                body = f"Name: {name}\nEmail: {email}\n\nMessage:\n{message}"
                msg.set_content(body)

                with smtplib.SMTP(smtp_host, smtp_port, timeout=10) as server:
                    server.starttls()
                    server.login(smtp_user, smtp_pass)
                    server.send_message(msg)
            except Exception:
                # If email sending fails, continue — ticket is stored
                pass

        return jsonify(ticket), 201
    except Exception as e:
        return jsonify({'error': 'Failed to create support ticket', 'details': str(e)}), 500


@support_bp.route('/tickets', methods=['GET'])
def list_tickets():
    try:
        tickets = list(db.support_tickets.find())
        for t in tickets:
            t['_id'] = str(t['_id'])
            t['created_at'] = to_rfc3339(t.get('created_at'))
        return jsonify(tickets)
    except Exception as e:
        return jsonify({'error': 'Failed to fetch tickets', 'details': str(e)}), 500
