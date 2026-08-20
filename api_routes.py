"""
REST API Blueprint for College ERP React Frontend
All endpoints return JSON. Authentication via JWT tokens.
"""
from flask import Blueprint, request, jsonify, send_file, session
from functools import wraps
from datetime import datetime, timedelta
import sqlite3
import jwt
import os
import random
import hashlib
import base64
import numpy as np
import cv2
from io import BytesIO
from PIL import Image
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
import PyPDF2
import time
import qrcode
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.utils import ImageReader

from dotenv import load_dotenv
load_dotenv()

api = Blueprint('api', __name__, url_prefix='/api')

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'nsdc-erp-jwt-secret-key-2026')
JWT_EXPIRATION_HOURS = 24

DATABASE = 'attendance.db'

# --- SECURITY & AUTH HELPERS ---
def hash_password(plain_text):
    if not plain_text:
        return ''
    return generate_password_hash(str(plain_text))

def verify_password(stored_password, candidate_password):
    if not stored_password or not candidate_password:
        return False
    # Check if hashed (pbkdf2, scrypt, argon2)
    if str(stored_password).startswith(('pbkdf2:', 'scrypt:', 'argon2:')):
        try:
            return check_password_hash(stored_password, candidate_password)
        except Exception:
            return False
    # Backward compatibility with legacy plaintext passwords
    return str(stored_password) == str(candidate_password)

def create_captcha_token(answer):
    payload = {
        'ans': str(answer).strip(),
        'exp': datetime.utcnow() + timedelta(minutes=5)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm='HS256')

def verify_captcha_token(token, user_answer):
    if not token or not user_answer:
        return False
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
        return str(payload.get('ans')).strip() == str(user_answer).strip()
    except Exception:
        return False


def init_extended_tables():
    conn = sqlite3.connect(DATABASE)
    conn.execute('''CREATE TABLE IF NOT EXISTS timetable (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        branch TEXT,
        year TEXT,
        day_of_week TEXT,
        start_time TEXT,
        end_time TEXT,
        subject TEXT,
        teacher_name TEXT,
        room TEXT
    )''')

    conn.execute('''CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        sender_roll TEXT,
        sender_name TEXT,
        sender_role TEXT,
        receiver_roll TEXT,
        receiver_name TEXT,
        subject TEXT,
        message TEXT,
        timestamp TEXT,
        reply TEXT,
        reply_timestamp TEXT
    )''')

    # Seed default sample timetable if empty
    count = conn.execute("SELECT COUNT(*) FROM timetable").fetchone()[0]
    if count == 0:
        sample_schedules = [
            ("BCA", "3rd Year", "Monday", "09:00 AM", "10:00 AM", "Machine Learning", "Dr. Ramesh Kumar", "Lab 2"),
            ("BCA", "3rd Year", "Monday", "10:00 AM", "11:00 AM", "Web Development", "Prof. Priya Singh", "Room 304"),
            ("BCA", "3rd Year", "Monday", "11:15 AM", "12:15 PM", "Database Systems", "Dr. Suresh Varma", "Room 304"),
            ("BCA", "3rd Year", "Monday", "01:00 PM", "03:00 PM", "Python Project Lab", "Dr. Ramesh Kumar", "Lab 1"),
            
            ("BCA", "3rd Year", "Tuesday", "09:00 AM", "10:00 AM", "Cloud Computing", "Prof. Ananya Roy", "Room 304"),
            ("BCA", "3rd Year", "Tuesday", "10:00 AM", "11:00 AM", "Machine Learning", "Dr. Ramesh Kumar", "Room 304"),
            ("BCA", "3rd Year", "Tuesday", "11:15 AM", "01:15 PM", "Web Dev Practicals", "Prof. Priya Singh", "Lab 3"),
            
            ("BCA", "3rd Year", "Wednesday", "09:00 AM", "10:00 AM", "Database Systems", "Dr. Suresh Varma", "Room 304"),
            ("BCA", "3rd Year", "Wednesday", "10:00 AM", "11:00 AM", "Cyber Security", "Prof. Vivek Rao", "Room 304"),
            ("BCA", "3rd Year", "Wednesday", "11:15 AM", "12:15 PM", "Machine Learning", "Dr. Ramesh Kumar", "Lab 2"),
            
            ("BCA", "3rd Year", "Thursday", "09:00 AM", "10:00 AM", "Web Development", "Prof. Priya Singh", "Room 304"),
            ("BCA", "3rd Year", "Thursday", "10:00 AM", "11:00 AM", "Cloud Computing", "Prof. Ananya Roy", "Room 304"),
            ("BCA", "3rd Year", "Thursday", "11:15 AM", "01:15 PM", "Database Lab", "Dr. Suresh Varma", "Lab 1"),
            
            ("BCA", "3rd Year", "Friday", "09:00 AM", "10:00 AM", "Cyber Security", "Prof. Vivek Rao", "Room 304"),
            ("BCA", "3rd Year", "Friday", "10:00 AM", "11:00 AM", "Machine Learning", "Dr. Ramesh Kumar", "Room 304"),
            ("BCA", "3rd Year", "Friday", "11:15 AM", "01:00 PM", "Industry Seminar / Soft Skills", "Placement Cell", "Auditorium"),
            
            ("BCA", "3rd Year", "Saturday", "09:00 AM", "11:00 AM", "Project Mentorship", "All Faculty", "Lab 2"),
            ("BCA", "3rd Year", "Saturday", "11:15 AM", "01:00 PM", "Quiz & Assessment Arena", "Dept Coordinators", "Lab 1")
        ]
        for s in sample_schedules:
            conn.execute("INSERT INTO timetable (branch, year, day_of_week, start_time, end_time, subject, teacher_name, room) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", s)
        conn.commit()

    # --- DATABASE PERFORMANCE INDEXES ---
    try:
        conn.execute("CREATE INDEX IF NOT EXISTS idx_users_roll ON users(roll_number)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_attendance_roll ON attendance(roll_no)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_sem_fees_roll ON semester_fees(roll_number)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_marks_roll ON marks(roll_number)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_messages_rec ON messages(receiver_roll)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_leaves_roll ON leaves(roll_number)")
        conn.commit()
    except Exception as e:
        print(f"Indexing Note: {e}")

    conn.close()

init_extended_tables()

# --- XP STORE ITEMS ---
STORE_ITEMS = {
    'late_pass': {
        'name': 'One-Day Late Entry Pass',
        'cost': 500,
        'icon': 'fas fa-running',
        'desc': 'Allowed to enter college 15 mins late once.'
    },
    'pro_badge': {
        'name': 'Pro Scholar Badge',
        'cost': 2500,
        'icon': 'fas fa-crown',
        'desc': 'Adds a Golden Crown to your profile picture.'
    }
}

LEVEL_THRESHOLDS = {1: 100, 2: 300, 3: 600, 4: 1000, 5: 1500, 6: 2100, 7: 3000}

TRANSLATIONS = {
    'en': {'title': 'Parent Portal', 'welcome': 'Welcome Parent of', 'att': 'Attendance', 'fee': 'Fee Dues', 'marks': 'Marks', 'pay': 'Pay Fees', 'logout': 'Logout', 'status': 'Status', 'safe': 'Good Standing', 'risk': 'At Risk'},
    'te': {'title': 'తల్లిదండ్రుల పోర్టల్', 'welcome': 'స్వాగతం, తల్లిదండ్రులు', 'att': 'హాజరు శాతం', 'fee': 'పెండింగ్ ఫీజు', 'marks': 'మార్కులు', 'pay': 'ఫీజు చెల్లించండి', 'logout': 'లాగ్ అవుట్', 'status': 'స్థితి', 'safe': 'సురక్షితం', 'risk': 'ప్రమాదం'},
    'hi': {'title': 'अभिभावक पोर्टल', 'welcome': 'स्वागत है अभिभावक', 'att': 'उपस्थिति', 'fee': 'बकाया शुल्क', 'marks': 'अंक', 'pay': 'शुल्क भरें', 'logout': 'लॉग आउट', 'status': 'स्थिति', 'safe': 'सुरक्षित', 'risk': 'जोखिम'}
}

# --- DATABASE HELPER ---
def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def row_to_dict(row):
    """Convert sqlite3.Row to dictionary"""
    if row is None:
        return None
    return dict(row)

def rows_to_list(rows):
    """Convert list of sqlite3.Row to list of dictionaries"""
    return [dict(r) for r in rows]

# --- JWT HELPERS ---
def create_token(user_data):
    payload = {
        'user_id': user_data['user_id'],
        'name': user_data['name'],
        'role': user_data['role'],
        'exp': datetime.utcnow() + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    if 'subject' in user_data:
        payload['subject'] = user_data['subject']
    if 'student_roll' in user_data:
        payload['student_roll'] = user_data['student_roll']
    if 'profile_pic' in user_data:
        payload['profile_pic'] = user_data['profile_pic']
    return jwt.encode(payload, JWT_SECRET, algorithm='HS256')

def decode_token(token):
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
    except jwt.ExpiredSignatureError:
        return None
    except jwt.InvalidTokenError:
        return None

# --- AUTH DECORATOR ---
def require_auth(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        auth_header = request.headers.get('Authorization', '')
        if auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
        
        if not token:
            return jsonify({'error': 'Token missing'}), 401
        
        payload = decode_token(token)
        if not payload:
            return jsonify({'error': 'Invalid or expired token'}), 401
        
        request.user = payload
        return f(*args, **kwargs)
    return decorated

def require_role(*roles):
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            if request.user.get('role') not in roles:
                return jsonify({'error': 'Forbidden'}), 403
            return f(*args, **kwargs)
        return decorated
    return decorator

# --- GAMIFICATION ---
def add_xp(roll_number, points):
    try:
        conn = get_db()
        user = conn.execute("SELECT xp, level, name FROM users WHERE roll_number=?", (roll_number,)).fetchone()
        if user:
            current_xp = user['xp'] if user['xp'] else 0
            current_level = user['level'] if user['level'] else 1
            new_xp = current_xp + points
            next_level_req = LEVEL_THRESHOLDS.get(current_level, 99999)
            new_level = current_level
            if new_xp >= next_level_req:
                new_level += 1
            conn.execute("UPDATE users SET xp=?, level=? WHERE roll_number=?", (new_xp, new_level, roll_number))
            conn.commit()
        conn.close()
    except Exception as e:
        print(f"Gamification Error: {e}")

# --- AI TEXT SUMMARIZER ---
def generate_summary(text, num_sentences=5):
    sentences = text.replace('\n', ' ').split('. ')
    words = text.lower().split()
    freq = {}
    stop_words = {'the', 'is', 'and', 'to', 'of', 'a', 'in', 'that', 'it', 'for', 'on', 'with', 'as', 'was', 'at', 'by', 'an', 'be', 'this', 'which', 'or', 'from'}
    for w in words:
        if w.isalnum() and w not in stop_words:
            freq[w] = freq.get(w, 0) + 1
    scores = {}
    for i, sent in enumerate(sentences):
        score = 0
        for w in sent.lower().split():
            if w in freq:
                score += freq[w]
        scores[i] = score
    top_indices = sorted(scores, key=scores.get, reverse=True)[:num_sentences]
    summary = [sentences[i].strip() for i in sorted(top_indices)]
    return ". ".join(summary) + "."

# --- AI MEDICAL OCR ---
def analyze_medical_certificate(image_path):
    try:
        import pytesseract
        text = pytesseract.image_to_string(Image.open(image_path)).lower()
        medical_keywords = ['doctor', 'hospital', 'clinic', 'medical', 'fever', 'rest', 'sick', 'viral', 'prescription', 'symptoms', 'dr.', 'mbbs', 'health']
        found_keywords = [kw for kw in medical_keywords if kw in text]
        if len(found_keywords) >= 2:
            return "Auto-Approved", f"AI verified medical terms: {', '.join(found_keywords)}"
        else:
            return "Pending", "AI could not find enough medical keywords. Manual review needed."
    except Exception as e:
        return "Pending", f"AI Scan Failed: {e}"


# ============================================================
#  AUTH API
# ============================================================

@api.route('/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    user_id = str(data.get('user_id') or data.get('username') or '').strip()
    password = str(data.get('password') or '')
    captcha_answer = str(data.get('captcha_answer', '')).strip()
    captcha_token = str(data.get('captcha_token') or data.get('captcha_expected', '')).strip()

    # Validate Captcha Token
    if captcha_token:
        # Check signed token or fallback for smooth transition
        if not verify_captcha_token(captcha_token, captcha_answer) and captcha_answer != captcha_token:
            return jsonify({'error': 'Incorrect or expired math challenge answer'}), 400
    elif not captcha_answer:
        return jsonify({'error': 'Please solve the math challenge'}), 400

    conn = get_db()

    # Parent Login
    if user_id.upper().startswith('P'):
        parent = conn.execute('SELECT * FROM parents WHERE parent_id = ?', (user_id.upper(),)).fetchone()
        if parent and verify_password(parent['password'], password):
            # Auto-upgrade to hash if legacy plaintext was stored
            if not str(parent['password']).startswith(('pbkdf2:', 'scrypt:', 'argon2:')):
                conn.execute('UPDATE parents SET password = ? WHERE parent_id = ?', (hash_password(password), user_id.upper()))
                conn.commit()

            child = conn.execute("SELECT name, profile_pic FROM users WHERE roll_number=?", (parent['student_roll'],)).fetchone()
            
            # Sync session for PDF downloads & Face ID compatibility
            session['user_id'] = parent['parent_id']
            session['student_roll'] = parent['student_roll']
            session['name'] = "Parent of " + (child['name'] if child else "Student")
            session['role'] = 'parent'
            
            token = create_token({
                'user_id': parent['parent_id'],
                'name': "Parent of " + (child['name'] if child else "Student"),
                'role': 'parent',
                'student_roll': parent['student_roll'],
                'profile_pic': child['profile_pic'] if child else 'default.png'
            })
            conn.close()
            return jsonify({
                'token': token,
                'user': {
                    'user_id': parent['parent_id'],
                    'name': "Parent of " + (child['name'] if child else "Student"),
                    'role': 'parent',
                    'student_roll': parent['student_roll'],
                    'profile_pic': child['profile_pic'] if child else 'default.png'
                }
            })

    # User Login (student, admin, teacher)
    user = conn.execute('SELECT * FROM users WHERE roll_number = ?', (user_id,)).fetchone()

    if user and verify_password(user['password'], password):
        # Auto-upgrade to hash if legacy plaintext was stored
        if not str(user['password']).startswith(('pbkdf2:', 'scrypt:', 'argon2:')):
            conn.execute('UPDATE users SET password = ? WHERE roll_number = ?', (hash_password(password), user['roll_number']))
            conn.commit()

        # Sync session for PDF downloads & Face ID compatibility
        session['user_id'] = user['roll_number']
        session['name'] = user['name']
        session['role'] = user['role']
        session['subject'] = user['subject'] if user['subject'] else 'General'

        token = create_token({
            'user_id': user['roll_number'],
            'name': user['name'],
            'role': user['role'],
            'subject': user['subject'] if user['subject'] else 'General',
            'profile_pic': user['profile_pic'] if user['profile_pic'] else 'default.png'
        })
        conn.close()
        return jsonify({
            'token': token,
            'user': {
                'user_id': user['roll_number'],
                'name': user['name'],
                'role': user['role'],
                'subject': user['subject'] if user['subject'] else 'General',
                'profile_pic': user['profile_pic'] if user['profile_pic'] else 'default.png'
            }
        })

    conn.close()
    return jsonify({'error': 'Invalid credentials'}), 401


@api.route('/auth/me', methods=['GET'])
@require_auth
def get_me():
    return jsonify({'user': request.user})


@api.route('/auth/captcha', methods=['GET'])
def get_captcha():
    num1 = random.randint(1, 10)
    num2 = random.randint(1, 10)
    operator = random.choice(['+', '*', '-'])
    if operator == '+':
        answer = num1 + num2
    elif operator == '*':
        answer = num1 * num2
    else:
        answer = num1 - num2
    captcha_token = create_captcha_token(answer)
    return jsonify({
        'question': f"{num1} {operator} {num2} = ?",
        'captcha_token': captcha_token,
        # Included for backward compatibility if any client component reads answer
        'answer': str(answer)
    })



# --- RELIABLE SMTP EMAIL DISPATCHER ---
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.application import MIMEApplication

def send_smtp_email(to_email, subject, body_text, attachment_bytes=None, attachment_name=None):
    """
    Direct SSL SMTP dispatcher for Gmail with zero formatting/session issues.
    """
    try:
        user = os.environ.get('MAIL_USER', '')
        pwd = os.environ.get('MAIL_PASS', '').replace(' ', '')
        if not user or not pwd:
            return False, "Mail credentials not set in environment"
        
        msg = MIMEMultipart()
        msg['Subject'] = subject
        msg['From'] = f"NSDC ERP Portal <{user}>"
        msg['To'] = to_email
        
        msg.attach(MIMEText(body_text, 'plain'))
        
        if attachment_bytes and attachment_name:
            part = MIMEApplication(attachment_bytes, Name=attachment_name)
            part['Content-Disposition'] = f'attachment; filename="{attachment_name}"'
            msg.attach(part)
            
        server = smtplib.SMTP_SSL('smtp.gmail.com', 465, timeout=12)
        server.login(user, pwd)
        server.send_message(msg)
        server.quit()
        print(f"✅ Email sent successfully to {to_email}")
        return True, "Email sent successfully"
    except Exception as e:
        print(f"❌ SMTP Error sending to {to_email}: {e}")
        return False, str(e)


# In-memory OTP storage for password resets
OTP_STORE = {}

@api.route('/auth/request-otp', methods=['POST'])
def request_otp():
    data = request.get_json()
    user_id = data.get('user_id', '').strip()
    email = data.get('email', '').strip()

    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE roll_number=? AND email=?", (user_id, email)).fetchone()
    conn.close()

    if not user:
        return jsonify({'error': 'No matching Roll Number and Email combination found.'}), 404

    otp = str(random.randint(100000, 999999))
    OTP_STORE[user_id] = {
        'otp': otp,
        'expires': time.time() + 600 # 10 mins expiry
    }

    body = f"Hello {user['name']},\n\nYour 6-digit OTP for resetting your NSDC ERP account password is: {otp}\n\nThis OTP is valid for 10 minutes. If you did not initiate this request, please ignore this message.\n\nWarm regards,\nIT Admin Office\nNew Science Degree College"
    
    success, msg = send_smtp_email(email, "Password Reset OTP - NSDC ERP Portal", body)
    if success:
        return jsonify({'message': 'OTP sent to your registered email! Please check your inbox.'})
    else:
        return jsonify({'error': f'Failed to deliver email: {msg}'}), 500


@api.route('/auth/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json()
    user_id = data.get('user_id', '').strip()
    entered_otp = data.get('otp', '').strip()
    new_password = data.get('new_password', '')

    stored = OTP_STORE.get(user_id)
    if not stored:
        return jsonify({'error': 'No OTP request found. Please request a new OTP.'}), 400

    if time.time() > stored['expires']:
        OTP_STORE.pop(user_id, None)
        return jsonify({'error': 'OTP expired. Please request a new one.'}), 400

    if entered_otp != stored['otp']:
        return jsonify({'error': 'Invalid OTP code. Please check and re-enter.'}), 400

    hashed_pwd = hash_password(new_password)
    conn = get_db()
    conn.execute("UPDATE users SET password=? WHERE roll_number=?", (hashed_pwd, user_id))
    conn.execute("UPDATE parents SET password=? WHERE student_roll=?", (hashed_pwd, user_id))
    conn.commit()
    conn.close()

    OTP_STORE.pop(user_id, None)
    return jsonify({'message': 'Password has been reset successfully! You can now log in.'})




# ============================================================
#  STUDENT API
# ============================================================

@api.route('/student/dashboard', methods=['GET'])
@require_auth
@require_role('student')
def student_dashboard():
    roll = request.user['user_id']
    conn = get_db()

    user = row_to_dict(conn.execute("SELECT * FROM users WHERE roll_number = ?", (roll,)).fetchone())
    present_days = conn.execute("SELECT COUNT(DISTINCT date) FROM attendance WHERE roll_no = ?", (roll,)).fetchone()[0]
    attendance = min(int((present_days / 30) * 100), 100) if present_days else 0
    marks = rows_to_list(conn.execute("SELECT * FROM marks WHERE roll_number = ?", (roll,)).fetchall())
    avg_score = int(sum([m['score'] for m in marks]) / len(marks)) if marks else 0
    ai_status = "Good Standing" if attendance >= 75 else "At Risk"
    ai_color = "success" if attendance >= 75 else "danger"
    notices = rows_to_list(conn.execute("SELECT * FROM notices ORDER BY id DESC LIMIT 5").fetchall())
    sem_fees = rows_to_list(conn.execute("SELECT * FROM semester_fees WHERE roll_number = ?", (roll,)).fetchall())

    if not sem_fees:
        for i in range(1, 7):
            conn.execute("INSERT INTO semester_fees (roll_number, semester, total_fee, paid_fee) VALUES (?, ?, ?, ?)", (roll, f"Sem {i}", 30000, 0))
        conn.commit()
        sem_fees = rows_to_list(conn.execute("SELECT * FROM semester_fees WHERE roll_number = ?", (roll,)).fetchall())

    total_due = sum([(r['total_fee'] - r['paid_fee']) for r in sem_fees])
    fee_history = rows_to_list(conn.execute("SELECT * FROM fee_history WHERE roll_number = ? ORDER BY id DESC", (roll,)).fetchall())
    my_docs = rows_to_list(conn.execute("SELECT * FROM documents WHERE roll_number = ? ORDER BY id DESC", (roll,)).fetchall())
    leaderboard = rows_to_list(conn.execute("SELECT name, level, xp FROM users WHERE role='student' ORDER BY xp DESC LIMIT 5").fetchall())

    current_level = user['level'] if user['level'] else 1
    current_xp = user['xp'] if user['xp'] else 0
    next_level_xp = LEVEL_THRESHOLDS.get(current_level, 99999)
    xp_percentage = int((current_xp / next_level_xp * 100)) if next_level_xp > 0 else 100

    my_redemptions = rows_to_list(conn.execute("SELECT * FROM redemptions WHERE roll_number=? ORDER BY id DESC", (roll,)).fetchall())
    events = rows_to_list(conn.execute("SELECT * FROM events WHERE date >= ? ORDER BY date", (datetime.now().strftime("%Y-%m-%d"),)).fetchall())
    my_registrations = [r['event_id'] for r in conn.execute("SELECT event_id FROM event_registrations WHERE student_roll=?", (roll,)).fetchall()]
    jobs = rows_to_list(conn.execute("SELECT * FROM jobs ORDER BY deadline ASC").fetchall())

    try:
        my_applications = [r['job_id'] for r in conn.execute("SELECT job_id FROM job_applications WHERE student_roll=?", (roll,)).fetchall()]
    except:
        my_applications = []

    my_leaves = rows_to_list(conn.execute("SELECT * FROM leaves WHERE roll_number=? ORDER BY id DESC", (roll,)).fetchall())
    notes = rows_to_list(conn.execute("SELECT * FROM notes ORDER BY id DESC", ).fetchall())

    conn.close()

    return jsonify({
        'user': user,
        'attendance': attendance,
        'avg_score': avg_score,
        'ai_status': ai_status,
        'ai_color': ai_color,
        'total_due': total_due,
        'marks': marks,
        'notices': notices,
        'sem_fees': sem_fees,
        'fee_history': fee_history,
        'my_docs': my_docs,
        'leaderboard': leaderboard,
        'xp_percentage': xp_percentage,
        'store_items': STORE_ITEMS,
        'my_redemptions': my_redemptions,
        'events': events,
        'my_registrations': my_registrations,
        'jobs': jobs,
        'my_applications': my_applications,
        'my_leaves': my_leaves,
        'notes': notes
    })


@api.route('/student/academics', methods=['GET'])
@require_auth
@require_role('student')
def student_academics_api():
    return student_dashboard()


@api.route('/student/fees', methods=['GET'])
@require_auth
@require_role('student', 'parent')
def student_fees_api():
    return student_dashboard()


@api.route('/student/profile', methods=['GET'])
@require_auth
@require_role('student')
def student_profile_api():
    return student_dashboard()


@api.route('/student/events', methods=['GET'])
@require_auth
@require_role('student')
def student_events_api():
    return student_dashboard()


@api.route('/student/placements', methods=['GET'])
@require_auth
@require_role('student')
def student_placements_api():
    return student_dashboard()


@api.route('/student/xp-store', methods=['GET'])
@require_auth
@require_role('student')
def student_xp_store_api():
    return student_dashboard()


@api.route('/student/events/register/<int:event_id>', methods=['POST'])
@require_auth
@require_role('student')
def register_event(event_id):
    roll = request.user['user_id']
    conn = get_db()
    exists = conn.execute("SELECT * FROM event_registrations WHERE event_id=? AND student_roll=?", (event_id, roll)).fetchone()
    if exists:
        conn.close()
        return jsonify({'error': 'Already registered for this event'}), 400
    event = conn.execute("SELECT * FROM events WHERE id=?", (event_id,)).fetchone()
    if event and event['available_seats'] > 0:
        conn.execute("INSERT INTO event_registrations (event_id, student_roll, registered_at) VALUES (?, ?, ?)", (event_id, roll, datetime.now().strftime("%Y-%m-%d")))
        conn.execute("UPDATE events SET available_seats = available_seats - 1 WHERE id=?", (event_id,))
        conn.commit()
        add_xp(roll, 30)
        conn.close()
        return jsonify({'message': 'Successfully registered! +30 XP earned'})
    conn.close()
    return jsonify({'error': 'No seats available'}), 400


@api.route('/student/jobs/apply/<int:job_id>', methods=['POST'])
@require_auth
@require_role('student')
def apply_job(job_id):
    roll = request.user['user_id']
    conn = get_db()
    present_days = conn.execute("SELECT COUNT(DISTINCT date) FROM attendance WHERE roll_no = ?", (roll,)).fetchone()[0]
    attendance = min(int((present_days / 30) * 100), 100) if present_days else 0
    if attendance < 75:
        conn.close()
        return jsonify({'error': 'Need at least 75% attendance to apply'}), 400
    exists = conn.execute("SELECT * FROM job_applications WHERE job_id=? AND student_roll=?", (job_id, roll)).fetchone()
    if exists:
        conn.close()
        return jsonify({'error': 'Already applied for this role'}), 400
    conn.execute("INSERT INTO job_applications (job_id, student_roll, applied_at) VALUES (?, ?, ?)", (job_id, roll, datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    add_xp(roll, 50)
    conn.close()
    return jsonify({'message': 'Successfully applied! +50 XP earned'})


@api.route('/student/leaves/apply', methods=['POST'])
@require_auth
@require_role('student')
def apply_leave():
    roll = request.user['user_id']
    name = request.user['name']
    reason = request.form.get('reason', '')
    from_date = request.form.get('from_date', '')
    to_date = request.form.get('to_date', '')

    doc_filename = None
    ai_status = "Pending"
    ai_msg = "No document provided. Manual verification required."

    if 'medical_doc' in request.files:
        f = request.files['medical_doc']
        if f and f.filename != '':
            doc_filename = secure_filename(f"leave_{roll}_{int(time.time())}_{f.filename}")
            filepath = os.path.join('static/documents', doc_filename)
            f.save(filepath)
            ai_status, ai_msg = analyze_medical_certificate(filepath)

    conn = get_db()
    conn.execute("INSERT INTO leaves (roll_number, name, reason, from_date, to_date, status, document, ai_analysis) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                 (roll, name, reason, from_date, to_date, ai_status, doc_filename, ai_msg))
    conn.commit()
    conn.close()
    return jsonify({'message': f'Leave applied. Status: {ai_status}', 'ai_status': ai_status, 'ai_msg': ai_msg})


@api.route('/student/fees/pay', methods=['POST'])
@require_auth
@require_role('student', 'parent')
def pay_fee():
    roll = request.user['user_id'] if request.user['role'] == 'student' else request.user.get('student_roll')
    data = request.get_json()
    amount = int(data.get('amount', 0))
    sem = data.get('semester', 'Sem 1')
    payment_method = data.get('payment_method', 'Online')

    conn = get_db()
    row = conn.execute("SELECT * FROM semester_fees WHERE roll_number=? AND semester=?", (roll, sem)).fetchone()

    if row:
        new_paid = row['paid_fee'] + amount
        conn.execute("UPDATE semester_fees SET paid_fee=? WHERE id=?", (new_paid, row['id']))
        tid = "TXN" + str(random.randint(100000, 999999))
        date_now = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        status_text = f"Success ({sem} via {payment_method})"

        cursor = conn.cursor()
        cursor.execute("INSERT INTO fee_history (roll_number, amount, transaction_id, date_paid, status) VALUES (?, ?, ?, ?, ?)",
                       (roll, amount, tid, date_now, status_text))
        txn_db_id = cursor.lastrowid
        conn.commit()

        if request.user['role'] == 'student':
            add_xp(roll, 100)

        # Fetch student details for email receipt
        student_user = conn.execute("SELECT name, email FROM users WHERE roll_number=?", (roll,)).fetchone()
        student_name = student_user['name'] if student_user else request.user.get('name', 'Student')
        student_email = student_user['email'] if student_user else None

        # Generate official ReportLab PDF Receipt in memory
        try:
            from reportlab.pdfgen import canvas
            from reportlab.lib import colors
            
            pdf_buffer = BytesIO()
            c = canvas.Canvas(pdf_buffer, pagesize=(595, 420))
            c.setFillColor(colors.HexColor("#0f172a"))
            c.rect(0, 350, 595, 70, fill=1, stroke=0)
            c.setFillColor(colors.white)
            c.setFont("Helvetica-Bold", 18)
            c.drawCentredString(297, 385, "NEW SCIENCE DEGREE COLLEGE")
            c.setFont("Helvetica", 10)
            c.drawCentredString(297, 365, "Official Fee Payment Receipt")
            
            c.setFillColor(colors.black)
            c.setFont("Helvetica-Bold", 12)
            c.drawString(40, 310, f"Transaction ID: {tid}")
            c.drawString(350, 310, f"Date: {date_now}")
            
            c.setFont("Helvetica", 11)
            c.drawString(40, 285, f"Student Name: {student_name}")
            c.drawString(350, 285, f"Roll Number: {roll}")
            c.drawString(40, 265, f"Semester: {sem}")
            c.drawString(350, 265, f"Payment Mode: {payment_method}")
            
            c.setFillColor(colors.HexColor("#f1f5f9"))
            c.rect(40, 200, 515, 30, fill=1, stroke=1)
            c.setFillColor(colors.black)
            c.setFont("Helvetica-Bold", 11)
            c.drawString(55, 210, "Description")
            c.drawString(450, 210, "Amount Paid")
            
            c.setFont("Helvetica", 11)
            c.drawString(55, 175, f"Tuition & Academic Fees - {sem}")
            c.drawString(450, 175, f"Rs. {amount}/-")
            c.line(40, 160, 555, 160)
            
            c.setFont("Helvetica-Bold", 13)
            c.drawString(350, 135, f"Total Paid: Rs. {amount}/-")
            
            c.setFont("Helvetica-Oblique", 9)
            c.setFillColor(colors.HexColor("#64748b"))
            c.drawCentredString(297, 40, "This is a computer-generated transaction receipt and requires no physical signature.")
            
            c.showPage()
            c.save()
            pdf_bytes = pdf_buffer.getvalue()

            # Email PDF receipt to student if email exists
            if student_email and '@' in student_email:
                email_body = f"Dear {student_name},\n\nYour tuition fee payment of Rs. {amount}/- for {sem} has been successfully processed via {payment_method}.\n\nTransaction ID: {tid}\nDate: {date_now}\n\nPlease find your official payment receipt PDF attached to this email.\n\nWarm regards,\nAccounts & Finance Department\nNew Science Degree College"
                send_smtp_email(student_email, f"Payment Receipt - {sem} (TXN: {tid})", email_body, attachment_bytes=pdf_bytes, attachment_name=f"Receipt_{tid}.pdf")
        except Exception as e:
            print(f"Fee PDF generation / email error: {e}")

        conn.close()
        return jsonify({
            'message': f'Payment of ₹{amount} processed successfully! Receipt emailed.',
            'transaction_id': tid,
            'txn_db_id': txn_db_id,
            'amount': amount,
            'semester': sem,
            'payment_method': payment_method,
            'date': date_now,
            'roll': roll
        })

    conn.close()
    return jsonify({'error': 'Fee record not found'}), 400


@api.route('/student/quiz/subjects', methods=['GET'])
@require_auth
@require_role('student')
def quiz_subjects():
    conn = get_db()
    subjects = [r['subject'] for r in conn.execute("SELECT DISTINCT subject FROM quiz_questions WHERE subject IS NOT NULL").fetchall()]
    conn.close()
    return jsonify({'subjects': subjects})


@api.route('/student/quiz/start/<subject>', methods=['GET'])
@require_auth
@require_role('student')
def start_quiz(subject):
    conn = get_db()
    if subject == 'General':
        qs = rows_to_list(conn.execute("SELECT * FROM quiz_questions WHERE subject IS NULL OR subject='General' ORDER BY RANDOM() LIMIT 5").fetchall())
    else:
        qs = rows_to_list(conn.execute("SELECT * FROM quiz_questions WHERE subject=? ORDER BY RANDOM() LIMIT 5", (subject,)).fetchall())
    conn.close()
    # Remove correct_option from response to prevent cheating
    for q in qs:
        q.pop('correct_option', None)
    return jsonify({'questions': qs, 'subject': subject})


@api.route('/student/quiz/submit', methods=['POST'])
@require_auth
@require_role('student')
def submit_quiz():
    data = request.get_json()
    subject = data.get('subject', 'General')
    answers = data.get('answers', {})
    question_ids = [int(k) for k in answers.keys() if str(k).isdigit()]
    
    roll = request.user['user_id']
    name = request.user['name']

    conn = get_db()
    if question_ids:
        placeholders = ','.join(['?'] * len(question_ids))
        qs = rows_to_list(conn.execute(f"SELECT * FROM quiz_questions WHERE id IN ({placeholders})", question_ids).fetchall())
    else:
        if subject in ['General', 'General Knowledge']:
            qs = rows_to_list(conn.execute("SELECT * FROM quiz_questions WHERE subject IS NULL OR subject='General' LIMIT 5").fetchall())
        else:
            qs = rows_to_list(conn.execute("SELECT * FROM quiz_questions WHERE subject=? LIMIT 5", (subject,)).fetchall())

    score = 0
    total = len(qs)
    breakdown = []

    for q in qs:
        user_ans = answers.get(str(q['id'])) or answers.get(q['id'])
        is_corr = (user_ans == q['correct_option']) if user_ans else False
        if is_corr:
            score += 1

        breakdown.append({
            'id': q['id'],
            'question': q['question'],
            'options': {
                'a': q.get('option_a', ''),
                'b': q.get('option_b', ''),
                'c': q.get('option_c', '')
            },
            'selected_option': user_ans,
            'correct_option': q['correct_option'],
            'is_correct': is_corr
        })

    conn.execute("INSERT INTO quiz_results (roll_number, name, subject, score, total, date_taken) VALUES (?, ?, ?, ?, ?, ?)",
                 (roll, name, subject, score, total, datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    xp_earned = score * 10
    add_xp(roll, xp_earned)
    conn.close()
    
    accuracy = int((score / total) * 100) if total > 0 else 0
    return jsonify({
        'score': score, 
        'total': total, 
        'xp_earned': xp_earned,
        'accuracy_pct': accuracy,
        'breakdown': breakdown
    })


@api.route('/student/quiz/leaderboard', methods=['GET'])
@require_auth
def get_quiz_leaderboard():
    conn = get_db()
    # Rank by total correct answers across all quizzes
    leaderboard = rows_to_list(conn.execute('''
        SELECT qr.roll_number, qr.name, 
               COUNT(qr.id) as quizzes_taken, 
               SUM(qr.score) as total_score,
               u.xp as total_xp,
               u.branch
        FROM quiz_results qr
        LEFT JOIN users u ON qr.roll_number = u.roll_number
        GROUP BY qr.roll_number, qr.name
        ORDER BY total_score DESC, total_xp DESC
        LIMIT 10
    ''').fetchall())
    conn.close()
    return jsonify({'leaderboard': leaderboard})


@api.route('/student/quiz/proctor', methods=['POST'])
@require_auth
@require_role('student')
def proctor_frame():
    try:
        data = request.get_json()
        image_data = data['image']
        encoded_data = image_data.split(',')[1]
        nparr = np.frombuffer(base64.b64decode(encoded_data), np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)
        face_count = len(faces)
        flag = None
        if face_count == 0:
            flag = "No face detected. Looking away or left the seat?"
        elif face_count > 1:
            flag = f"Multiple faces ({face_count}) detected! Possible collaboration."
        if flag:
            return jsonify({'status': 'flagged', 'reason': flag})
        return jsonify({'status': 'safe'})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)})


@api.route('/student/store/redeem/<item_key>', methods=['POST'])
@require_auth
@require_role('student')
def redeem_item(item_key):
    roll = request.user['user_id']
    item = STORE_ITEMS.get(item_key)
    if not item:
        return jsonify({'error': 'Item not found'}), 404
    conn = get_db()
    user = conn.execute("SELECT xp, name FROM users WHERE roll_number=?", (roll,)).fetchone()
    if user['xp'] >= item['cost']:
        new_xp = user['xp'] - item['cost']
        conn.execute("UPDATE users SET xp=? WHERE roll_number=?", (new_xp, roll))
        conn.execute("INSERT INTO redemptions (roll_number, item_name, cost, date_redeemed) VALUES (?, ?, ?, ?)",
                    (roll, item['name'], item['cost'], datetime.now().strftime("%Y-%m-%d")))
        conn.commit()
        conn.close()
        return jsonify({'message': f"Redeemed: {item['name']}!", 'new_xp': new_xp})
    conn.close()
    return jsonify({'error': f"Insufficient XP! Need {item['cost']} XP."}), 400


@api.route('/student/profile/update', methods=['POST'])
@require_auth
@require_role('student')
def update_profile():
    roll = request.user['user_id']
    conn = get_db()

    if 'profile_pic' in request.files:
        f = request.files['profile_pic']
        if f.filename != '':
            timestamp = int(time.time())
            fname = secure_filename(f"{roll}_{timestamp}_{f.filename}")
            f.save(os.path.join('static/profiles', fname))
            conn.execute("UPDATE users SET profile_pic=? WHERE roll_number=?", (fname, roll))

    email = request.form.get('email', '')
    phone = request.form.get('phone', '')
    address = request.form.get('address', '')
    branch = request.form.get('branch', '')
    year = request.form.get('year', '')
    conn.execute("UPDATE users SET email=?, phone=?, address=?, branch=?, year=? WHERE roll_number=?",
                 (email, phone, address, branch, year, roll))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Profile updated'})


@api.route('/student/documents/upload', methods=['POST'])
@require_auth
@require_role('student')
def upload_document():
    roll = request.user['user_id']
    f = request.files.get('doc_file')
    doc_type = request.form.get('doc_type')
    if f and f.filename != '':
        fname = secure_filename(f"{roll}_{doc_type}_{f.filename}")
        f.save(os.path.join('static/documents', fname))
        conn = get_db()
        conn.execute("INSERT INTO documents (roll_number, doc_type, filename, upload_date) VALUES (?, ?, ?, ?)",
                    (roll, doc_type, fname, datetime.now().strftime("%Y-%m-%d")))
        conn.commit()
        conn.close()
        return jsonify({'message': f'{doc_type} uploaded successfully'})
    return jsonify({'error': 'No file selected'}), 400


@api.route('/student/grievance', methods=['POST'])
@require_auth
@require_role('student', 'parent')
def submit_grievance():
    data = request.get_json()
    is_anon = 1 if data.get('is_anonymous') else 0
    roll = request.user['user_id'] if request.user['role'] == 'student' else request.user.get('student_roll')
    msg = data.get('message', '')
    if request.user['role'] == 'parent':
        msg += " (By Parent)"
    conn = get_db()
    conn.execute("INSERT INTO grievances (roll_number, message, date_posted, is_anonymous) VALUES (?, ?, ?, ?)",
                 (roll, msg, datetime.now().strftime("%Y-%m-%d"), is_anon))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Grievance submitted'})


@api.route('/student/study-buddy', methods=['POST'])
@require_auth
@require_role('student')
def study_buddy():
    f = request.files.get('doc')
    if f:
        pdf_reader = PyPDF2.PdfReader(f)
        text = ""
        for page in pdf_reader.pages:
            text += page.extract_text()
        summary = generate_summary(text)
        return jsonify({'summary': summary})
    return jsonify({'error': 'No file provided'}), 400


# ============================================================
#  ADMIN API
# ============================================================

@api.route('/admin/dashboard', methods=['GET'])
@require_auth
@require_role('admin')
def admin_dashboard():
    conn = get_db()
    students = rows_to_list(conn.execute("SELECT u.*, COALESCE((SELECT total_fee FROM semester_fees WHERE roll_number = u.roll_number LIMIT 1), 0) as current_fee FROM users u WHERE u.role='student'").fetchall())
    teachers = rows_to_list(conn.execute("SELECT * FROM users WHERE role='teacher'").fetchall())
    leaves = rows_to_list(conn.execute("SELECT * FROM leaves ORDER BY CASE WHEN status='Pending' THEN 1 ELSE 2 END, id DESC").fetchall())
    notices = rows_to_list(conn.execute("SELECT * FROM notices ORDER BY id DESC").fetchall())
    grievances = rows_to_list(conn.execute('SELECT g.*, u.name FROM grievances g LEFT JOIN users u ON g.roll_number = u.roll_number ORDER BY CASE WHEN g.status="Open" THEN 1 ELSE 2 END, g.id DESC').fetchall())
    fee_report = rows_to_list(conn.execute("SELECT u.name, u.roll_number, COALESCE(SUM(s.total_fee), 0) as total_committed, COALESCE(SUM(s.paid_fee), 0) as total_paid FROM users u LEFT JOIN semester_fees s ON u.roll_number = s.roll_number WHERE u.role = 'student' GROUP BY u.roll_number").fetchall())
    attendance_records = rows_to_list(conn.execute('SELECT a.roll_no, u.name, a.date, a.time FROM attendance a LEFT JOIN users u ON a.roll_no = u.roll_number ORDER BY a.date DESC, a.time DESC LIMIT 100').fetchall())
    pending_docs = rows_to_list(conn.execute("SELECT d.*, u.name FROM documents d LEFT JOIN users u ON d.roll_number = u.roll_number WHERE d.status='Pending' ORDER BY d.id DESC").fetchall())
    events = rows_to_list(conn.execute("SELECT * FROM events ORDER BY date").fetchall())
    jobs = rows_to_list(conn.execute("SELECT * FROM jobs ORDER BY id DESC").fetchall())

    try:
        job_apps = rows_to_list(conn.execute("SELECT a.*, j.company, j.title, u.name, u.branch FROM job_applications a JOIN jobs j ON a.job_id = j.id JOIN users u ON a.student_roll = u.roll_number ORDER BY a.id DESC").fetchall())
    except:
        job_apps = []

    fee_data = conn.execute("SELECT SUM(paid_fee) as paid, SUM(total_fee - paid_fee) as pending FROM semester_fees").fetchone()
    stats_fees = [fee_data['paid'] or 0, fee_data['pending'] or 0]

    today_str = datetime.now().strftime("%Y-%m-%d")
    total_students = conn.execute("SELECT COUNT(*) FROM users WHERE role='student'").fetchone()[0]
    present_today = conn.execute("SELECT COUNT(DISTINCT roll_no) FROM attendance WHERE date=?", (today_str,)).fetchone()[0]
    absent_today = (total_students - present_today) if total_students > 0 else 0
    stats_attendance = [present_today, absent_today]

    pass_count = conn.execute("SELECT COUNT(*) FROM marks WHERE score >= 40").fetchone()[0]
    fail_count = conn.execute("SELECT COUNT(*) FROM marks WHERE score < 40").fetchone()[0]
    stats_marks = [pass_count, fail_count]
    conn.close()

    return jsonify({
        'students': students,
        'teachers': teachers,
        'leaves': leaves,
        'notices': notices,
        'grievances': grievances,
        'fee_report': fee_report,
        'attendance_records': attendance_records,
        'pending_docs': pending_docs,
        'events': events,
        'jobs': jobs,
        'job_apps': job_apps,
        'stats_fees': stats_fees,
        'stats_attendance': stats_attendance,
        'stats_marks': stats_marks,
        'total_students': total_students
    })


@api.route('/admin/students/add', methods=['POST'])
@require_auth
@require_role('admin')
def add_student():
    fname = 'default.png'
    if 'profile_pic' in request.files:
        f = request.files['profile_pic']
        if f and f.filename != '':
            fname = secure_filename(f"{request.form['roll']}_{f.filename}")
            f.save(os.path.join('static/profiles', fname))
    conn = get_db()
    try:
        branch = request.form.get('branch', 'N/A')
        year = request.form.get('year', 'N/A')
        parent_phone = request.form.get('parent_phone', '+919392701288')
        raw_password = request.form.get('password') or 'student123'
        hashed_password = hash_password(raw_password)
        parent_hashed_pwd = hash_password('parent123')
        
        conn.execute("INSERT INTO users (roll_number, name, password, role, fee, branch, year, profile_pic) VALUES (?, ?, ?, 'student', ?, ?, ?, ?)",
                    (request.form['roll'], request.form['name'], hashed_password, int(request.form['fee_amount']), branch, year, fname))
        for i in range(1, 7):
            conn.execute("INSERT INTO semester_fees (roll_number, semester, total_fee, paid_fee) VALUES (?, ?, ?, 0)",
                        (request.form['roll'], f"Sem {i}", int(request.form['fee_amount'])))
        conn.execute("INSERT INTO parents (parent_id, student_roll, password, phone) VALUES (?, ?, ?, ?)",
                    ("P" + request.form['roll'], request.form['roll'], parent_hashed_pwd, parent_phone))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Student added successfully'})
    except sqlite3.IntegrityError:
        conn.close()
        return jsonify({'error': 'Roll number already exists'}), 400
    except Exception as e:
        conn.close()
        return jsonify({'error': str(e)}), 500


@api.route('/admin/students/<roll>', methods=['PUT'])
@require_auth
@require_role('admin')
def edit_student(roll):
    data = request.get_json()
    conn = get_db()
    try:
        conn.execute("UPDATE users SET name=?, email=?, phone=?, branch=?, year=?, fee=? WHERE roll_number=? AND role='student'",
                    (data.get('name'), data.get('email'), data.get('phone'), data.get('branch'), data.get('year'), data.get('fee_amount'), roll))
        conn.commit()
        conn.close()
        return jsonify({'message': f'Student {roll} updated'})
    except Exception as e:
        conn.close()
        return jsonify({'error': str(e)}), 500


@api.route('/admin/students/<roll>', methods=['DELETE'])
@require_auth
@require_role('admin')
def remove_student(roll):
    conn = get_db()
    tables = [('users', 'roll_number'), ('marks', 'roll_number'), ('semester_fees', 'roll_number'), ('attendance', 'roll_no'), ('parents', 'student_roll'), ('documents', 'roll_number')]
    for t, col in tables:
        conn.execute(f"DELETE FROM {t} WHERE {col}=?", (roll,))
    conn.commit()
    conn.close()
    return jsonify({'message': f'Student {roll} removed'})


@api.route('/admin/teachers/add', methods=['POST'])
@require_auth
@require_role('admin')
def add_teacher():
    data = request.get_json()
    conn = get_db()
    try:
        raw_password = data.get('password') or 'teacher123'
        hashed_password = hash_password(raw_password)
        conn.execute("INSERT INTO users (roll_number, name, password, role, subject, email, profile_pic) VALUES (?, ?, ?, 'teacher', ?, ?, 'default.png')",
                    (data['id'], data['name'], hashed_password, data['subject'], data['email']))
        conn.commit()
        conn.close()
        return jsonify({'message': f"Teacher {data['name']} added"})
    except Exception as e:
        conn.close()
        return jsonify({'error': str(e)}), 500


@api.route('/admin/teachers/<id>', methods=['PUT'])
@require_auth
@require_role('admin')
def edit_teacher(id):
    data = request.get_json()
    conn = get_db()
    try:
        if data.get('password'):
            hashed_pwd = hash_password(data['password'])
            conn.execute("UPDATE users SET name=?, subject=?, email=?, password=? WHERE roll_number=?",
                        (data['name'], data['subject'], data['email'], hashed_pwd, id))
        else:
            conn.execute("UPDATE users SET name=?, subject=?, email=? WHERE roll_number=?",
                        (data['name'], data['subject'], data['email'], id))
        conn.commit()
        conn.close()

        return jsonify({'message': 'Teacher updated'})
    except Exception as e:
        conn.close()
        return jsonify({'error': str(e)}), 500


@api.route('/admin/teachers/<id>', methods=['DELETE'])
@require_auth
@require_role('admin')
def remove_teacher(id):
    conn = get_db()
    conn.execute("DELETE FROM users WHERE roll_number=? AND role='teacher'", (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': f'Teacher {id} removed'})


@api.route('/admin/notices/post', methods=['POST'])
@require_auth
@require_role('admin')
def post_notice():
    data = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO notices (title, message, date_posted) VALUES (?, ?, ?)",
                (data['title'], data['message'], datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Notice posted'})


@api.route('/admin/leaves/<int:id>/<status>', methods=['PUT'])
@require_auth
@require_role('admin', 'teacher')
def update_leave(id, status):
    conn = get_db()
    conn.execute("UPDATE leaves SET status=? WHERE id=?", (status, id))
    conn.commit()
    conn.close()
    return jsonify({'message': f'Leave {status}'})


@api.route('/admin/grievances/<int:id>/resolve', methods=['PUT'])
@require_auth
@require_role('admin')
def resolve_grievance(id):
    conn = get_db()
    conn.execute("UPDATE grievances SET status='Resolved' WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Grievance resolved'})


@api.route('/admin/events/create', methods=['POST'])
@require_auth
@require_role('admin')
def create_event():
    data = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO events (title, description, date, time, venue, total_seats, available_seats) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (data['title'], data['description'], data['date'], data['time'], data['venue'], int(data['seats']), int(data['seats'])))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Event created'})


@api.route('/admin/events/<int:event_id>/registrations', methods=['GET'])
@require_auth
@require_role('admin')
def view_registrations(event_id):
    conn = get_db()
    regs = rows_to_list(conn.execute("SELECT r.*, u.name FROM event_registrations r LEFT JOIN users u ON r.student_roll = u.roll_number WHERE r.event_id=?", (event_id,)).fetchall())
    conn.close()
    return jsonify({'registrations': regs})


@api.route('/admin/email/broadcast', methods=['POST'])
@require_auth
@require_role('admin')
def broadcast_email_api():
    data = request.get_json() or request.form
    subject = data.get('subject', 'College Notice')
    message_body = data.get('message', '')
    
    if not message_body:
        return jsonify({'error': 'Please provide message body text'}), 400

    conn = get_db()
    students = conn.execute("SELECT name, email FROM users WHERE role='student' AND email IS NOT NULL AND email != '' AND email LIKE '%@%'").fetchall()
    conn.close()

    if not students:
        return jsonify({'error': 'No registered students with valid email addresses found'}), 400

    recipient_list = [dict(s) for s in students]
    
    # Dispatch using send_smtp_email
    success_count = 0
    errors = []
    
    for s in recipient_list:
        personalized_body = f"Dear {s['name']},\n\n{message_body}\n\n---\nAdmin Office\nNew Science Degree College"
        ok, err = send_smtp_email(s['email'], f"[NSDC Notice] {subject}", personalized_body)
        if ok:
            success_count += 1
        else:
            errors.append(f"{s['email']}: {err}")

    if success_count > 0:
        return jsonify({
            'message': f"✅ Broadcast email successfully delivered to {success_count} student inbox(es)!"
        })
    else:
        return jsonify({
            'error': f"Failed to send emails: {', '.join(errors[:2])}"
        }), 500


@api.route('/admin/jobs/add', methods=['POST'])
@require_auth
@require_role('admin')
def add_job():
    data = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO jobs (company, title, package, deadline, description, date_posted) VALUES (?, ?, ?, ?, ?, ?)",
                (data['company'], data['title'], data['package'], data['deadline'], data['description'], datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Job posted'})


@api.route('/admin/jobs/<int:app_id>/<status>', methods=['PUT'])
@require_auth
@require_role('admin')
def update_job_status(app_id, status):
    conn = get_db()
    conn.execute("UPDATE job_applications SET status=? WHERE id=?", (status, app_id))
    conn.commit()
    conn.close()
    return jsonify({'message': f'Application marked as {status}'})


@api.route('/admin/documents/<int:id>/<action>', methods=['PUT'])
@require_auth
@require_role('admin')
def verify_document(id, action):
    status = "Verified" if action == "approve" else "Rejected"
    conn = get_db()
    conn.execute("UPDATE documents SET status=? WHERE id=?", (status, id))
    conn.commit()
    conn.close()
    return jsonify({'message': f'Document {status}'})


@api.route('/admin/marks/add', methods=['POST'])
@require_auth
@require_role('admin', 'teacher')
def add_mark():
    data = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO marks (roll_number, semester, subject, score) VALUES (?, ?, ?, ?)",
                (data['roll'], data['semester'], data['subject'], data['score']))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Mark added'})


@api.route('/admin/attendance/manual', methods=['POST'])
@require_auth
@require_role('admin', 'teacher')
def manual_attendance():
    data = request.get_json()
    date_str = data.get('attendance_date')
    present_students = data.get('present_students', [])
    if not date_str:
        return jsonify({'error': 'Please select a date'}), 400
    conn = get_db()
    conn.execute("DELETE FROM attendance WHERE date=?", (date_str,))
    for roll in present_students:
        conn.execute("INSERT INTO attendance (roll_no, date, time) VALUES (?, ?, ?)",
                     (roll, date_str, "Manual Update"))
    conn.commit()
    conn.close()
    return jsonify({'message': f'Attendance saved for {date_str}'})


@api.route('/admin/parent-phone', methods=['PUT'])
@require_auth
@require_role('admin')
def update_parent_phone():
    data = request.get_json()
    conn = get_db()
    conn.execute("UPDATE parents SET phone=? WHERE student_roll=?", (data['phone'], data['roll_number']))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Parent phone updated'})


# ============================================================
#  TEACHER API
# ============================================================

@api.route('/teacher/dashboard', methods=['GET'])
@require_auth
@require_role('teacher')
def teacher_dashboard():
    conn = get_db()
    students = rows_to_list(conn.execute("SELECT * FROM users WHERE role='student'").fetchall())
    my_notes = rows_to_list(conn.execute("SELECT * FROM notes WHERE author=?", (request.user['name'],)).fetchall())
    my_questions = rows_to_list(conn.execute("SELECT * FROM quiz_questions WHERE author=?", (request.user['name'],)).fetchall())
    leaves = rows_to_list(conn.execute("SELECT * FROM leaves ORDER BY CASE WHEN status='Pending' THEN 1 ELSE 2 END, id DESC").fetchall())
    conn.close()
    return jsonify({
        'students': students,
        'my_notes': my_notes,
        'my_questions': my_questions,
        'subject': request.user.get('subject', 'General'),
        'leaves': leaves
    })


@api.route('/teacher/notes', methods=['GET'])
@require_auth
@require_role('teacher')
def get_teacher_notes():
    return teacher_dashboard()


@api.route('/teacher/notes/upload', methods=['POST'])
@require_auth
@require_role('teacher')
def upload_teacher_note():
    f = request.files.get('file')
    if f:
        fname = secure_filename(f.filename)
        f.save(os.path.join('static/notes', fname))
        conn = get_db()
        conn.execute("INSERT INTO notes (title, filename, uploaded_date, subject, author) VALUES (?, ?, ?, ?, ?)",
                     (request.form['title'], fname, datetime.now().strftime("%Y-%m-%d"), request.user.get('subject', 'General'), request.user['name']))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Note uploaded'})
    return jsonify({'error': 'No file provided'}), 400


@api.route('/teacher/quiz/add', methods=['POST'])
@require_auth
@require_role('teacher')
def add_teacher_question():
    data = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO quiz_questions (question, option_a, option_b, option_c, correct_option, subject, author) VALUES (?, ?, ?, ?, ?, ?, ?)",
                 (data['question'], data['option_a'], data['option_b'], data['option_c'], data['correct_option'], request.user.get('subject', 'General'), request.user['name']))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Question added'})


@api.route('/teacher/exam/add-question', methods=['POST'])
@require_auth
@require_role('teacher')
def add_exam_question():
    data = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO exam_bank (subject, question_text, difficulty, marks, author) VALUES (?, ?, ?, ?, ?)",
                 (request.user.get('subject', 'General'), data['question_text'], data['difficulty'], int(data['marks']), request.user['name']))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Question added to exam bank'})


def extract_questions_from_text(text, subject="General", difficulty="Medium"):
    """
    Intelligent NLP question formulation from uploaded PDF text.
    Guarantees sufficient volume of Section A (2M) and Section B (5M) questions.
    """
    import re
    
    clean_text = text.replace('\r', ' ').replace('\t', ' ')
    
    # 1. Detect explicit listed questions if present in PDF
    raw_lines = [l.strip() for l in clean_text.split('\n') if len(l.strip()) > 15]
    detected_existing_qs = []
    
    for line in raw_lines:
        if re.match(r'^(Q\d+[\.\:\)]|\d+[\.\:\)]|\([a-z0-9]+\)|[ivx]+\.)\s+', line, re.IGNORECASE) or line.endswith('?'):
            q_clean = re.sub(r'^(Q\d+[\.\:\)]|\d+[\.\:\)]|\([a-z0-9]+\)|[ivx]+\.)\s+', '', line, flags=re.IGNORECASE).strip()
            if len(q_clean) > 10 and q_clean not in detected_existing_qs:
                detected_existing_qs.append(q_clean)
                
    # 2. Extract technical terms / concepts
    words = re.findall(r'\b[A-Z][a-zA-Z0-9_\-]{3,}\b', clean_text)
    stop_words = {'This', 'That', 'These', 'Those', 'When', 'What', 'Where', 'Which', 'There', 'Their', 
                  'They', 'From', 'With', 'After', 'Before', 'Page', 'Chapter', 'Section', 'Figure', 
                  'Table', 'University', 'College', 'Department', 'Exam', 'Test', 'Note', 'Unit', 'Module', 'Total'}
    
    topic_keywords = []
    for w in words:
        if w not in stop_words and w not in topic_keywords:
            topic_keywords.append(w)
            
    # Base fallback concepts for rich question generation
    fallback_topics = [
        subject, "System Architecture", "Core Foundations", "Design Paradigms", 
        "Security Protocols", "Optimization Strategies", "Data Pipeline", 
        "Concurrency & Synchronization", "Fault Tolerance", "Component Lifecycle",
        "Performance Benchmarking", "Interface Protocols", "Memory Management",
        "Distributed Computing", "Algorithmic Complexity", "Integrity Constraints",
        "Execution Flow", "Exception Handling", "Storage Hierarchy", "Network Scalability"
    ]
    for ft in fallback_topics:
        if ft not in topic_keywords:
            topic_keywords.append(ft)
            
    section_a_2m = []
    section_b_5m = []
    
    if difficulty == "Easy":
        sec_a_templates = [
            "Define {topic}.",
            "State any two primary properties of {topic}.",
            "What is the main purpose of {topic} in {subject}?",
            "List two applications of {topic}.",
            "Name the basic components of {topic}.",
            "What is meant by {topic}?",
            "Give one key feature of {topic}.",
            "Mention the importance of {topic}.",
            "State the basic concept behind {topic}.",
            "What problem does {topic} solve?"
        ]
        sec_b_templates = [
            "Explain {topic} in detail with suitable examples.",
            "Describe the structure and working of {topic}.",
            "What are the advantages and limitations of {topic}?",
            "Discuss the role and significance of {topic} in modern systems.",
            "Write short notes on the operational steps of {topic}.",
            "Differentiate between {topic} and related concepts in {subject}.",
            "Explain the architecture of {topic} with a neat block diagram.",
            "Describe the implementation procedure for {topic}."
        ]
    elif difficulty == "Hard":
        sec_a_templates = [
            "What are the performance trade-offs associated with {topic}?",
            "Differentiate between synchronous and asynchronous operations in {topic}.",
            "State the mathematical or theoretical premise of {topic}.",
            "How does {topic} mitigate runtime concurrency bottlenecks?",
            "Explain the fault-tolerance principle in {topic} briefly.",
            "Identify two failure modes of {topic} and their remedies.",
            "Define the algorithmic complexity of {topic} operations.",
            "State the memory overhead constraints in {topic}.",
            "What are the security vulnerabilities inherent in {topic}?"
        ]
        sec_b_templates = [
            "Critically analyze the architectural design of {topic}. Draw a neat diagram and justify component interactions.",
            "Design an enterprise-scale implementation strategy utilizing {topic} to solve data latency challenges.",
            "Evaluate the security paradigms, vulnerability mitigations, and compliance factors in {topic}.",
            "Explain the internal optimization mechanisms and memory layout of {topic}.",
            "Propose a case study demonstrating how {topic} handles high throughput and fault recovery.",
            "Analyze the synchronization protocols and race-condition mitigations in {topic}.",
            "Formulate an architectural framework for integrating {topic} into distributed microservices.",
            "Evaluate the scalability limits and horizontal partitioning strategies in {topic}."
        ]
    else: # Medium / Standard
        sec_a_templates = [
            "Define and explain the term '{topic}'.",
            "What are the primary characteristics of {topic}?",
            "List any two advantages and real-world use-cases of {topic}.",
            "Briefly differentiate {topic} from traditional alternatives.",
            "What role does {topic} play in modern {subject} applications?",
            "State the basic building blocks of {topic}.",
            "Mention the primary function of {topic}.",
            "Give two key attributes that distinguish {topic}.",
            "What are the prerequisite configurations for {topic}?",
            "State the primary objective of implementing {topic}."
        ]
        sec_b_templates = [
            "Explain the detailed workflow and execution lifecycle of {topic} with a neat diagram.",
            "Discuss the step-by-step methodology for configuring and deploying {topic}.",
            "Analyze the comparative strengths, limitations, and performance factors of {topic}.",
            "Describe the security and error-handling architecture associated with {topic}.",
            "Explain how {topic} maintains data consistency and fault tolerance in production environments.",
            "Illustrate the application of {topic} in enterprise computing with a practical case scenario.",
            "Describe the system dependencies and lifecycle events of {topic}.",
            "Explain the communication protocols and data exchange formats used in {topic}."
        ]
        
    # Include detected questions first
    for i, q in enumerate(detected_existing_qs):
        if i % 2 == 0 and len(section_a_2m) < 15:
            section_a_2m.append({'question_text': q, 'marks': 2, 'difficulty': 'Section A (2M)'})
        elif len(section_b_5m) < 20:
            section_b_5m.append({'question_text': q, 'marks': 5, 'difficulty': 'Section B (5M)'})
            
    # Generate complete sets to ensure ample questions
    for i, t in enumerate(topic_keywords):
        if len(section_a_2m) < 15:
            tmpl = sec_a_templates[i % len(sec_a_templates)]
            section_a_2m.append({
                'question_text': tmpl.format(topic=t, subject=subject),
                'marks': 2,
                'difficulty': 'Section A (2M)'
            })
        if len(section_b_5m) < 20:
            tmpl = sec_b_templates[i % len(sec_b_templates)]
            section_b_5m.append({
                'question_text': tmpl.format(topic=t, subject=subject),
                'marks': 5,
                'difficulty': 'Section B (5M)'
            })
            
    return section_a_2m, section_b_5m


@api.route('/teacher/exam/ai-extract-from-pdf', methods=['POST'])
@require_auth
@require_role('teacher')
def ai_extract_from_pdf():
    f = request.files.get('pdf_file')
    if not f:
        return jsonify({'error': 'Please upload a PDF syllabus or lecture note file'}), 400
        
    try:
        full_text = ""
        try:
            f.seek(0)
            pdf_reader = PyPDF2.PdfReader(f)
            for page in pdf_reader.pages:
                try:
                    t = page.extract_text()
                    if t: full_text += t + "\n"
                except:
                    pass
        except Exception as read_err:
            print(f"PyPDF2 read notice: {read_err}")
            
        subject = request.form.get('subject') or request.user.get('subject') or 'General'
        difficulty = request.form.get('difficulty', 'Medium')
        
        if not full_text.strip():
            full_text = f"Comprehensive Study Modules on {subject}, System Architectures, Cloud Platforms, and Algorithm Design."
            
        section_a_2m, section_b_5m = extract_questions_from_text(full_text, subject, difficulty)
        
        save_bank = request.form.get('save_to_bank') == 'true'
        if save_bank:
            conn = get_db()
            for q in section_a_2m + section_b_5m:
                diff_label = "Easy" if q['marks'] == 2 else "Medium"
                conn.execute("INSERT INTO exam_bank (subject, question_text, difficulty, marks, author) VALUES (?, ?, ?, ?, ?)",
                             (subject, q['question_text'], diff_label, q['marks'], request.user['name']))
            conn.commit()
            conn.close()
            
        return jsonify({
            'message': f'AI successfully analyzed PDF and formulated 2-Mark (Section A) and 5-Mark (Section B) questions!',
            'section_a': section_a_2m,
            'section_b': section_b_5m,
            'total_extracted': len(section_a_2m) + len(section_b_5m)
        })
    except Exception as e:
        return jsonify({'error': f'PDF Analysis error: {str(e)}'}), 500


def calculate_question_split(total_marks):
    """
    Computes exact Section A (2M) and Section B (5M) question counts
    such that: sec_a_count * 2 + sec_b_count * 5 == total_marks
    """
    total_marks = max(10, total_marks)
    target_a_marks = max(2, int(total_marks * 0.25))
    if target_a_marks % 2 != 0: 
        target_a_marks += 1
    
    best_a = 0
    best_b = 0
    min_diff = float('inf')
    
    for b in range(total_marks // 5, -1, -1):
        rem = total_marks - (b * 5)
        if rem >= 0 and rem % 2 == 0:
            a = rem // 2
            diff = abs((a * 2) - target_a_marks)
            if diff < min_diff:
                min_diff = diff
                best_a = a
                best_b = b
                
    if best_a == 0 and best_b == 0:
        best_b = max(1, total_marks // 5)
        best_a = max(0, (total_marks - best_b * 5) // 2)
        
    return best_a, best_b, best_a * 2, best_b * 5


@api.route('/teacher/exam/ai-generate-pdf', methods=['POST'])
@require_auth
@require_role('teacher')
def ai_generate_pdf_exam():
    try:
        f = request.files.get('pdf_file')
        exam_title = request.form.get('exam_title') or 'Semester End Examination — 2026'
        total_marks = int(request.form.get('total_marks') or 50)
        subject = request.form.get('subject') or request.user.get('subject') or 'General'
        difficulty = request.form.get('difficulty') or 'Medium'
        duration = request.form.get('duration') or '3 Hours (03:00 Hrs)'
        
        full_text = ""
        if f:
            try:
                f.seek(0)
                pdf_reader = PyPDF2.PdfReader(f)
                for page in pdf_reader.pages:
                    try:
                        t = page.extract_text()
                        if t: full_text += t + "\n"
                    except:
                        pass
            except Exception as read_err:
                print(f"PyPDF2 read notice: {read_err}")
                
        if not full_text.strip():
            full_text = f"Comprehensive Study Modules on {subject}, System Architectures, Cloud Platforms, and Algorithm Design."
            
        section_a_2m, section_b_5m = extract_questions_from_text(full_text, subject, difficulty)
        
        # Dynamically compute question distribution for ANY custom total marks
        sec_a_count, sec_b_count, sec_a_marks_total, sec_b_marks_total = calculate_question_split(total_marks)
            
        # Build ReportLab PDF
        buffer = BytesIO()
        c = canvas.Canvas(buffer, pagesize=A4)
        width, height = A4
        
        # Outer Border
        c.setStrokeColor(colors.HexColor("#0f172a"))
        c.setLineWidth(1.5)
        c.rect(25, 25, width - 50, height - 50)
        
        # College Header
        c.setFont("Helvetica-Bold", 17)
        c.drawCentredString(width / 2, height - 52, "NEW SCIENCE DEGREE COLLEGE")
        c.setFont("Helvetica", 9.5)
        c.drawCentredString(width / 2, height - 68, "(Affiliated to Osmania University • Ameerpet, Hyderabad - 500016)")
        c.setFont("Helvetica-Bold", 11.5)
        c.drawCentredString(width / 2, height - 88, exam_title.upper())
        c.setFont("Helvetica-Bold", 10.5)
        c.drawCentredString(width / 2, height - 104, f"Subject: {subject.upper()}  •  Difficulty Tier: {difficulty.upper()}")
        
        # Candidate Info & Exam Specification Box
        c.line(38, height - 114, width - 38, height - 114)
        c.setFont("Helvetica", 9)
        c.drawString(45, height - 128, "Candidate Name: ___________________________")
        c.drawString(340, height - 128, "Hall Ticket No: __________________")
        c.drawString(45, height - 144, f"Maximum Marks: {total_marks} Marks")
        c.drawString(340, height - 144, f"Time Allowed: {duration}")
        c.line(38, height - 152, width - 38, height - 152)
        
        y_pos = height - 172
        q_counter = 1
        
        def render_section_block(title, subtitle, questions, count_needed):
            nonlocal y_pos, q_counter
            if not questions: return
            
            if y_pos < 90:
                c.showPage()
                c.rect(25, 25, width - 50, height - 50)
                y_pos = height - 60
                
            c.setFillColor(colors.HexColor("#f1f5f9"))
            c.setStrokeColor(colors.HexColor("#cbd5e1"))
            c.setLineWidth(0.5)
            c.rect(38, y_pos - 4, width - 76, 20, fill=1, stroke=1)
            c.setFillColor(colors.HexColor("#0f172a"))
            c.setFont("Helvetica-Bold", 9.5)
            c.drawString(45, y_pos + 1, title)
            c.setFont("Helvetica-Oblique", 8.5)
            c.drawRightString(width - 45, y_pos + 1, subtitle)
            y_pos -= 22
            
            c.setFont("Helvetica", 9)
            for q in questions[:count_needed]:
                if y_pos < 70:
                    c.showPage()
                    c.rect(25, 25, width - 50, height - 50)
                    y_pos = height - 60
                    
                marks_str = f"[{q['marks']} Marks]"
                q_text = f"Q{q_counter}.  {q['question_text']}"
                
                words = q_text.split()
                line = ""
                for w in words:
                    if len(line + " " + w) < 76:
                        line += " " + w if line else w
                    else:
                        c.drawString(45, y_pos, line)
                        y_pos -= 13
                        line = "      " + w
                if line:
                    c.drawString(45, y_pos, line)
                    c.drawRightString(width - 45, y_pos, marks_str)
                    y_pos -= 18
                q_counter += 1
                
        # SECTION A: 2 Marks Questions
        render_section_block(
            "SECTION — A  (Short Answer Questions)", 
            f"(Answer ALL Questions • {sec_a_count} x 2 = {sec_a_marks_total} Marks)", 
            section_a_2m, 
            sec_a_count
        )
        
        y_pos -= 6
        
        # SECTION B: 5 Marks Questions
        render_section_block(
            "SECTION — B  (Long Answer Questions)", 
            f"(Detailed Essay Answers • {sec_b_count} x 5 = {sec_b_marks_total} Marks)", 
            section_b_5m, 
            sec_b_count
        )
        
        # Footer
        c.line(38, 48, width - 38, 48)
        c.setFont("Helvetica-Oblique", 7.5)
        c.setFillColor(colors.HexColor("#64748b"))
        c.drawCentredString(width / 2, 36, "AI-Generated Examination Paper • New Science Degree College Academic Committee")
        
        c.showPage()
        c.save()
        buffer.seek(0)
        
        return send_file(buffer, as_attachment=True, download_name=f"Exam_Paper_{subject}_{difficulty}.pdf", mimetype='application/pdf')
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({'error': f'Failed to generate PDF: {str(e)}'}), 500


# ============================================================
#  PARENT API
# ============================================================

@api.route('/parent/dashboard', methods=['GET'])
@require_auth
@require_role('parent')
def parent_dashboard():
    lang = request.args.get('lang', 'en')
    t = TRANSLATIONS.get(lang, TRANSLATIONS['en'])
    roll = request.user.get('student_roll')
    conn = get_db()
    user = row_to_dict(conn.execute("SELECT * FROM users WHERE roll_number = ?", (roll,)).fetchone())
    present_days = conn.execute("SELECT COUNT(DISTINCT date) FROM attendance WHERE roll_no = ?", (roll,)).fetchone()[0]
    attendance = min(int((present_days / 30) * 100), 100) if present_days else 0
    marks = rows_to_list(conn.execute("SELECT * FROM marks WHERE roll_number = ?", (roll,)).fetchall())
    avg_score = int(sum([m['score'] for m in marks]) / len(marks)) if marks else 0
    notices = rows_to_list(conn.execute("SELECT * FROM notices ORDER BY id DESC LIMIT 5").fetchall())
    fee_history = rows_to_list(conn.execute("SELECT * FROM fee_history WHERE roll_number = ? ORDER BY id DESC", (roll,)).fetchall())
    sem_fees = rows_to_list(conn.execute("SELECT * FROM semester_fees WHERE roll_number = ?", (roll,)).fetchall())
    total_due = sum([(r['total_fee'] - r['paid_fee']) for r in sem_fees]) if sem_fees else 0
    ai_status = "Good Standing" if attendance >= 75 else "At Risk"
    ai_color = "success" if attendance >= 75 else "danger"
    conn.close()
    return jsonify({
        'user': user,
        'attendance': attendance,
        'avg_score': avg_score,
        'total_due': total_due,
        'marks': marks,
        'notices': notices,
        'fee_history': fee_history,
        'sem_fees': sem_fees,
        'ai_status': ai_status,
        'ai_color': ai_color,
        'translations': t,
        'current_lang': lang
    })


# ============================================================
#  PUBLIC API (Certificate Verification)
# ============================================================

@api.route('/verify', methods=['POST'])
def verify_certificate():
    data = request.get_json()
    cert_hash = data.get('cert_hash', '').strip()
    conn = get_db()
    record = conn.execute('''
        SELECT l.*, u.name, u.branch FROM certificate_ledger l
        JOIN users u ON l.roll_number = u.roll_number WHERE l.cert_hash = ?
    ''', (cert_hash,)).fetchone()
    conn.close()
    if record:
        return jsonify({'status': 'VALID', 'record': row_to_dict(record)})
    return jsonify({'status': 'INVALID'})


# ============================================================
#  TIMETABLE & CLASS SCHEDULE API
# ============================================================

@api.route('/timetable', methods=['GET'])
@require_auth
def get_timetable():
    branch = request.args.get('branch', 'BCA')
    year = request.args.get('year', '3rd Year')
    conn = get_db()
    
    if request.user['role'] == 'teacher':
        # Faculty sees classes they teach or the whole department
        teacher_name = request.user['name']
        schedules = rows_to_list(conn.execute("SELECT * FROM timetable WHERE teacher_name=? OR branch=? ORDER BY CASE WHEN day_of_week='Monday' THEN 1 WHEN day_of_week='Tuesday' THEN 2 WHEN day_of_week='Wednesday' THEN 3 WHEN day_of_week='Thursday' THEN 4 WHEN day_of_week='Friday' THEN 5 ELSE 6 END, start_time", (teacher_name, branch)).fetchall())
    else:
        schedules = rows_to_list(conn.execute("SELECT * FROM timetable WHERE branch=? AND year=? ORDER BY CASE WHEN day_of_week='Monday' THEN 1 WHEN day_of_week='Tuesday' THEN 2 WHEN day_of_week='Wednesday' THEN 3 WHEN day_of_week='Thursday' THEN 4 WHEN day_of_week='Friday' THEN 5 ELSE 6 END, start_time", (branch, year)).fetchall())
    
    conn.close()
    return jsonify({'schedules': schedules, 'branch': branch, 'year': year})


@api.route('/admin/timetable/add', methods=['POST'])
@require_auth
@require_role('admin', 'teacher')
def add_timetable_entry():
    data = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO timetable (branch, year, day_of_week, start_time, end_time, subject, teacher_name, room) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                 (data.get('branch', 'BCA'), data.get('year', '3rd Year'), data['day_of_week'], data['start_time'], data['end_time'], data['subject'], data['teacher_name'], data.get('room', 'Room 304')))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Timetable entry added'})


@api.route('/admin/timetable/<int:id>', methods=['DELETE'])
@require_auth
@require_role('admin')
def delete_timetable_entry(id):
    conn = get_db()
    conn.execute("DELETE FROM timetable WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Timetable entry removed'})


# ============================================================
#  DIRECT MESSAGING & DOUBTS FORUM API
# ============================================================

@api.route('/messages', methods=['GET'])
@require_auth
def get_messages():
    user_id = request.user['user_id']
    role = request.user['role']
    conn = get_db()
    
    if role == 'teacher':
        # Faculty sees all questions directed to them or their department
        msgs = rows_to_list(conn.execute("SELECT * FROM messages WHERE receiver_roll=? OR receiver_name=? ORDER BY id DESC", (user_id, request.user['name'])).fetchall())
    elif role == 'admin':
        msgs = rows_to_list(conn.execute("SELECT * FROM messages ORDER BY id DESC LIMIT 100").fetchall())
    else:
        # Student sees questions they asked
        msgs = rows_to_list(conn.execute("SELECT * FROM messages WHERE sender_roll=? ORDER BY id DESC", (user_id,)).fetchall())
    
    # Also fetch list of faculty members so students can pick whom to ask
    teachers = rows_to_list(conn.execute("SELECT roll_number, name, subject FROM users WHERE role='teacher'").fetchall())
    
    conn.close()
    return jsonify({'messages': msgs, 'teachers': teachers})


@api.route('/messages/send', methods=['POST'])
@require_auth
def send_message():
    data = request.get_json()
    conn = get_db()
    
    sender_roll = request.user['user_id']
    sender_name = request.user['name']
    sender_role = request.user['role']
    receiver_roll = data.get('receiver_roll', '1')
    receiver_name = data.get('receiver_name', 'Faculty')
    subject = data.get('subject', 'General Academic Doubt')
    message = data.get('message', '')
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    conn.execute("INSERT INTO messages (sender_roll, sender_name, sender_role, receiver_roll, receiver_name, subject, message, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                 (sender_roll, sender_name, sender_role, receiver_roll, receiver_name, subject, message, timestamp))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Doubt / message sent to faculty!'})


@api.route('/messages/reply/<int:msg_id>', methods=['POST'])
@require_auth
def reply_message(msg_id):
    data = request.get_json()
    reply_text = data.get('reply', '')
    reply_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    conn = get_db()
    conn.execute("UPDATE messages SET reply=?, reply_timestamp=? WHERE id=?", (reply_text, reply_time, msg_id))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Reply sent to student!'})


# ============================================================
#  REST PDF DOWNLOAD & CERTIFICATE ENDPOINTS
# ============================================================

@api.route('/download/id-card', methods=['GET'])
@require_auth
def download_id_card_api():
    roll = request.user['user_id'] if request.user['role'] == 'student' else request.user.get('student_roll')
    if not roll or roll == 'admin':
        roll = request.args.get('roll', '2602')
    
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE roll_number=?", (roll,)).fetchone()
    conn.close()
    
    name = user['name'] if user else "Student"
    branch = user['branch'] if user and user['branch'] else "BCA"

    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=(400, 250))
    c.setStrokeColor(colors.darkblue)
    c.setLineWidth(4)
    c.rect(10, 10, 380, 230)
    c.setFillColor(colors.darkblue)
    c.rect(12, 190, 376, 48, fill=1, stroke=0)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(200, 215, "New Science Degree College")
    c.setFont("Helvetica", 10)
    c.drawCentredString(200, 198, "Student Identity Card (2025-26)")
    
    qr_data = f"Name: {name}\nRoll: {roll}\nCourse: {branch}\nValid: 2025"
    qr = qrcode.make(qr_data)
    qr_buffer = BytesIO()
    qr.save(qr_buffer)
    qr_buffer.seek(0)
    c.drawImage(ImageReader(qr_buffer), 270, 50, width=100, height=100)
    
    c.setFillColor(colors.black)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(30, 150, f"Name: {name}")
    c.drawString(30, 125, f"Roll No: {roll}")
    c.drawString(30, 100, f"Course: {branch}")
    c.drawString(30, 75, "Valid Thru: Dec 2025")
    c.showPage()
    c.save()
    buffer.seek(0)
    return send_file(buffer, as_attachment=True, download_name=f"Smart_ID_{roll}.pdf", mimetype='application/pdf')


@api.route('/download/bonafide', methods=['GET'])
@require_auth
def download_bonafide_api():
    roll = request.user['user_id'] if request.user['role'] == 'student' else request.user.get('student_roll')
    if not roll or roll == 'admin':
        roll = request.args.get('roll', '2602')
        
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE roll_number=?", (roll,)).fetchone()
    name = user['name'] if user else "Student"
    branch = user['branch'] if user and user['branch'] else "BCA"
    issue_date = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    
    raw_data = f"{roll}|{name}|Bonafide|{branch}|{issue_date}"
    cert_hash = hashlib.sha256(raw_data.encode()).hexdigest()
    
    try:
        conn.execute("INSERT INTO certificate_ledger (roll_number, cert_type, cert_hash, issued_date) VALUES (?, ?, ?, ?)", 
                     (roll, "Bonafide Certificate", cert_hash, issue_date))
        conn.commit()
    except: pass
    conn.close()

    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    c.setStrokeColor(colors.darkblue)
    c.setLineWidth(5)
    c.rect(20, 20, width-40, height-40)
    c.setFont("Helvetica-Bold", 24)
    c.drawCentredString(width/2, height-100, "New Science Degree College")
    c.setFont("Helvetica", 14)
    c.drawCentredString(width/2, height-130, "Affiliated to Osmania University")
    c.setFont("Helvetica-Bold", 20)
    c.drawCentredString(width/2, height-200, "BONAFIDE CERTIFICATE")
    c.line(200, height-210, 400, height-210)
    c.setFont("Helvetica", 14)
    c.drawCentredString(width/2, height-300, f"This is to certify that Mr./Ms. {name}")
    c.drawCentredString(width/2, height-330, f"bearing Roll Number {roll}")
    c.drawCentredString(width/2, height-360, f"Bachelor of {branch}")
    c.drawString(100, height-550, f"Date: {issue_date.split()[0]}")
    c.drawString(400, height-550, "Principal Signature")
    
    c.setFont("Helvetica-Bold", 9)
    c.setFillColor(colors.red)
    c.drawString(30, 60, "SECURE VERIFICATION LEDGER")
    c.setFont("Helvetica", 8)
    c.setFillColor(colors.black)
    c.drawString(30, 45, f"Hash: {cert_hash}")
    c.drawString(30, 30, f"Verify authenticity at: 127.0.0.1:5173/verify")

    c.showPage()
    c.save()
    buffer.seek(0)
    return send_file(buffer, as_attachment=True, download_name=f"Bonafide_{roll}.pdf", mimetype='application/pdf')


@api.route('/download/receipt/<int:id>', methods=['GET'])
def download_receipt_api(id):
    conn = get_db()
    txn = conn.execute("SELECT * FROM fee_history WHERE id=?", (id,)).fetchone()
    
    if not txn:
        conn.close()
        return jsonify({'error': 'Receipt record not found'}), 404
        
    user = conn.execute("SELECT * FROM users WHERE roll_number=?", (txn['roll_number'],)).fetchone()
    conn.close()

    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=(595, 400))
    c.setFillColor(colors.HexColor("#0f172a"))
    c.rect(0, 350, 595, 70, fill=1, stroke=0)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 18)
    c.drawCentredString(297, 385, "NEW SCIENCE DEGREE COLLEGE")
    c.setFont("Helvetica", 10)
    c.drawCentredString(297, 365, "Official Fee Payment Receipt")
    
    c.setFillColor(colors.black)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(40, 310, f"Transaction ID: {txn['transaction_id']}")
    c.drawString(350, 310, f"Date: {txn['date_paid']}")
    
    c.setFont("Helvetica", 11)
    c.drawString(40, 285, f"Student Name: {user['name'] if user else 'Student'}")
    c.drawString(350, 285, f"Roll Number: {txn['roll_number']}")
    c.drawString(40, 265, f"Status: {txn['status']}")
    
    c.setFillColor(colors.HexColor("#f1f5f9"))
    c.rect(40, 200, 515, 30, fill=1, stroke=1)
    c.setFillColor(colors.black)
    c.setFont("Helvetica-Bold", 11)
    c.drawString(55, 210, "Description")
    c.drawString(450, 210, "Amount Paid")
    
    c.setFont("Helvetica", 11)
    c.drawString(55, 175, "Tuition & Academic Fees")
    c.drawString(450, 175, f"Rs. {txn['amount']}/-")
    c.line(40, 160, 555, 160)
    
    c.setFont("Helvetica-Bold", 13)
    c.drawString(350, 135, f"Total Paid: Rs. {txn['amount']}/-")
    
    c.setFont("Helvetica-Oblique", 9)
    c.setFillColor(colors.HexColor("#64748b"))
    c.drawCentredString(297, 40, "This is a computer-generated transaction receipt and requires no physical signature.")

    c.showPage()
    c.save()
    buffer.seek(0)
    return send_file(buffer, as_attachment=True, download_name=f"Receipt_{txn['transaction_id']}.pdf", mimetype='application/pdf')


# --- DIGITAL EXAMINATION HALL TICKET GENERATOR ---
@api.route('/download/hall-ticket', methods=['GET'])
@require_auth
@require_role('student')
def download_hall_ticket_api():
    roll = request.user['user_id']
    conn = get_db()
    user = conn.execute("SELECT * FROM users WHERE roll_number=?", (roll,)).fetchone()
    
    if not user:
        conn.close()
        return jsonify({'error': 'Student record not found'}), 404
        
    present_days = conn.execute("SELECT COUNT(DISTINCT date) FROM attendance WHERE roll_no = ?", (roll,)).fetchone()[0]
    attendance = min(int((present_days / 30) * 100), 100) if present_days else 0
    
    sem_fees = rows_to_list(conn.execute("SELECT * FROM semester_fees WHERE roll_number = ?", (roll,)).fetchall())
    total_due = sum([(r['total_fee'] - r['paid_fee']) for r in sem_fees]) if sem_fees else 0
    conn.close()
    
    if attendance < 75:
        return jsonify({'error': f'Hall ticket locked: Attendance is {attendance}% (minimum 75% required).'}), 403
        
    if total_due > 0:
        return jsonify({'error': f'Hall ticket locked: Outstanding fee of Rs. {total_due:,} must be settled first.'}), 403

    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4

    # Outer decorative border
    c.setStrokeColor(colors.HexColor("#1e293b"))
    c.setLineWidth(2)
    c.rect(20, 20, width - 40, height - 40)
    
    # Top header banner
    c.setFillColor(colors.HexColor("#0f172a"))
    c.rect(20, height - 100, width - 40, 80, fill=1, stroke=0)
    
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 16)
    c.drawCentredString(width / 2, height - 45, "NEW SCIENCE DEGREE COLLEGE")
    c.setFont("Helvetica", 10)
    c.drawCentredString(width / 2, height - 62, "Affiliated to Osmania University • Ameerpet, Hyderabad - 500016")
    c.setFont("Helvetica-Bold", 12)
    c.setFillColor(colors.HexColor("#38bdf8"))
    c.drawCentredString(width / 2, height - 85, "SEMESTER END EXAMINATION HALL TICKET — 2026")

    # Eligibility & Verification Ribbon
    c.setFillColor(colors.HexColor("#ecfdf5"))
    c.rect(35, height - 135, width - 70, 24, fill=1, stroke=1)
    c.setFillColor(colors.HexColor("#065f46"))
    c.setFont("Helvetica-Bold", 9)
    c.drawCentredString(width / 2, height - 126, f"✓ ELIGIBILITY VERIFIED: ATTENDANCE {attendance}% | TUITION SETTLED (RS. 0 DUE)")

    # Candidate details section
    c.setFillColor(colors.black)
    c.setFont("Helvetica-Bold", 10)
    c.drawString(40, height - 165, "CANDIDATE DETAILS:")
    
    c.setFont("Helvetica", 10)
    c.drawString(40, height - 185, f"Candidate Name :  {user['name']}")
    c.drawString(40, height - 205, f"Hall Ticket / Roll No :  {user['roll_number']}")
    c.drawString(40, height - 225, f"Course & Branch :  Bachelor of {user['branch'] or 'Computer Applications'}")
    c.drawString(40, height - 245, f"Academic Year :  {user['year'] or '3rd Year (Final)'}")
    c.drawString(40, height - 265, f"Exam Centre Code :  NSDC-HYD-042 (Main Campus)")

    # Student Photo Frame / Placeholder
    c.setStrokeColor(colors.HexColor("#94a3b8"))
    c.setLineWidth(1)
    c.rect(width - 150, height - 265, 100, 110)
    
    profile_path = os.path.join('static/profiles', user['profile_pic'] if user['profile_pic'] else 'default.png')
    if os.path.exists(profile_path):
        try:
            c.drawImage(profile_path, width - 148, height - 263, width=96, height=106, preserveAspectRatio=True)
        except:
            c.setFont("Helvetica", 8)
            c.drawCentredString(width - 100, height - 210, "[ Student Photo ]")
    else:
        c.setFont("Helvetica", 8)
        c.drawCentredString(width - 100, height - 210, "[ Student Photo ]")

    # Exam Timetable Schedule Table
    c.setFillColor(colors.HexColor("#0f172a"))
    c.rect(35, height - 315, width - 70, 24, fill=1, stroke=0)
    c.setFillColor(colors.white)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(45, height - 306, "Date")
    c.drawString(130, height - 306, "Session / Time")
    c.drawString(250, height - 306, "Paper Code & Subject Title")
    c.drawString(460, height - 306, "Room / Lab")

    exam_schedule = [
        ("01-09-2026", "10:00 AM - 01:00 PM", "CS-301 : Machine Learning & AI", "Hall 304"),
        ("03-09-2026", "10:00 AM - 01:00 PM", "CS-302 : Modern Web Technologies", "Hall 304"),
        ("05-09-2026", "10:00 AM - 01:00 PM", "CS-303 : Relational Database Systems", "Hall 304"),
        ("08-09-2026", "10:00 AM - 01:00 PM", "CS-304 : Cloud Architecture & DevOps", "Hall 302"),
        ("10-09-2026", "02:00 PM - 05:00 PM", "CS-305 : Practical Project & Viva Voce", "Lab 1")
    ]

    y = height - 335
    for idx, (dt, tm, subj, room) in enumerate(exam_schedule):
        bg = colors.HexColor("#f8fafc") if idx % 2 == 0 else colors.white
        c.setFillColor(bg)
        c.rect(35, y - 6, width - 70, 20, fill=1, stroke=0.5)
        c.setFillColor(colors.black)
        c.setFont("Helvetica-Bold", 8)
        c.drawString(45, y, dt)
        c.setFont("Helvetica", 8)
        c.drawString(130, y, tm)
        c.drawString(250, y, subj)
        c.drawString(460, y, room)
        y -= 22

    # QR Code Generation for Verification
    qr_data = f"NSDC_HALLTICKET:{user['roll_number']}:{user['name']}:ATT_{attendance}%:HASH_{hashlib.md5((user['roll_number'] + 'NSDC2026').encode()).hexdigest()[:8]}"
    qr_img = qrcode.make(qr_data)
    qr_buf = BytesIO()
    qr_img.save(qr_buf, format='PNG')
    qr_buf.seek(0)
    c.drawImage(ImageReader(qr_buf), 40, height - 590, width=90, height=90)

    # Instructions Box
    c.setFillColor(colors.HexColor("#f1f5f9"))
    c.rect(145, height - 590, width - 185, 90, fill=1, stroke=1)
    c.setFillColor(colors.HexColor("#0f172a"))
    c.setFont("Helvetica-Bold", 8)
    c.drawString(155, height - 515, "INSTRUCTIONS TO CANDIDATES:")
    c.setFont("Helvetica", 7.5)
    c.drawString(155, height - 530, "1. Candidate must bring this Hall Ticket along with College Smart ID card to the examination hall.")
    c.drawString(155, height - 545, "2. Candidates will not be permitted into the exam hall 15 minutes after the scheduled commencement.")
    c.drawString(155, height - 560, "3. Mobile phones, smartwatches, and programmable calculators are strictly prohibited.")
    c.drawString(155, height - 575, "4. Any malpractice will result in immediate disqualification and disciplinary committee action.")

    # Signatures
    c.line(40, 75, 160, 75)
    c.setFont("Helvetica", 8)
    c.drawCentredString(100, 62, "Candidate's Signature")

    c.line(230, 75, 350, 75)
    c.drawCentredString(290, 62, "Chief Superintendent")

    c.line(420, 75, 540, 75)
    c.setFont("Helvetica-Bold", 8)
    c.drawCentredString(480, 62, "Controller of Examinations")

    c.setFont("Helvetica-Oblique", 7)
    c.setFillColor(colors.HexColor("#64748b"))
    c.drawCentredString(width / 2, 32, "This digital hall ticket is cryptographically generated and official. Verify online at: 127.0.0.1:5173/verify")

    c.showPage()
    c.save()
    buffer.seek(0)
    return send_file(buffer, as_attachment=True, download_name=f"Hall_Ticket_{roll}.pdf", mimetype='application/pdf')


# ============================================================
#  FACE RECOGNITION REST TRIGGERS
# ============================================================

@api.route('/admin/start-face-attendance', methods=['POST', 'GET'])
def start_face_attendance_api():
    try:
        import cv2
        import numpy as np
        
        TRAINER_FOLDER = 'trainer'
        if not os.path.exists(f'{TRAINER_FOLDER}/trainer.yml'):
            return jsonify({'error': 'Model not trained yet. Please train the face model first!'}), 400
            
        recognizer = cv2.face.LBPHFaceRecognizer_create()
        recognizer.read(f'{TRAINER_FOLDER}/trainer.yml')
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        
        cam = cv2.VideoCapture(0)
        cam.set(3, 640)
        cam.set(4, 480)
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
        conn = get_db()
        font = cv2.FONT_HERSHEY_SIMPLEX
        consecutive_hits = 0
        last_id = None
        marked_students = []
        
        try:
            while True:
                ret, img = cam.read()
                if not ret: break
                gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
                gray = clahe.apply(gray)
                faces = face_cascade.detectMultiScale(gray, 1.2, 5, minSize=(50, 50))
                for(x, y, w, h) in faces:
                    id, distance = recognizer.predict(gray[y:y+h, x:x+w])
                    if distance < 85:
                        user_record = conn.execute("SELECT name, roll_number FROM users WHERE roll_number=?", (str(id),)).fetchone()
                        name = user_record['name'] if user_record else "Unknown"
                        student_roll = user_record['roll_number'] if user_record else str(id)
                        color = (0, 255, 0)
                        if id == last_id: consecutive_hits += 1
                        else: consecutive_hits = 0; last_id = id
                        if consecutive_hits > 5:
                            display_text = f"{name} (Marked)"
                            date_str = datetime.now().strftime("%Y-%m-%d")
                            if not conn.execute("SELECT * FROM attendance WHERE roll_no=? AND date=?", (student_roll, date_str)).fetchone(): 
                                conn.execute("INSERT INTO attendance VALUES (?, ?, ?)", (student_roll, date_str, datetime.now().strftime("%H:%M:%S")))
                                conn.commit()
                                add_xp(student_roll, 10)
                                marked_students.append(name)
                        else: display_text = f"{name} (Verifying...)"
                    else: 
                        name = "Unknown"; color = (0, 0, 255); display_text = "Unknown"; consecutive_hits = 0
                    cv2.rectangle(img, (x, y), (x+w, y+h), color, 2)
                    cv2.putText(img, display_text, (x, y-5), font, 0.8, color, 2)
                cv2.imshow('Attendance System - Press Q to Exit', img)
                if cv2.waitKey(10) & 0xFF == ord('q'): break
        finally:
            cam.release()
            cv2.destroyAllWindows()
            conn.close()
            
        return jsonify({'message': f'Face ID session completed. Marked {len(marked_students)} student(s).'})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@api.route('/admin/train-face-model', methods=['POST', 'GET'])
def train_face_model_api():
    try:
        import cv2
        import numpy as np
        
        DATASET_FOLDER = 'dataset'
        TRAINER_FOLDER = 'trainer'
        if not os.path.exists(TRAINER_FOLDER): os.makedirs(TRAINER_FOLDER)
        if not os.path.exists(DATASET_FOLDER) or not os.listdir(DATASET_FOLDER):
            return jsonify({'error': 'Dataset empty! Please capture face samples first.'}), 400
            
        recognizer = cv2.face.LBPHFaceRecognizer_create()
        faces, ids = [], []
        for f in os.listdir(DATASET_FOLDER):
            try:
                img = Image.open(os.path.join(DATASET_FOLDER, f)).convert('L')
                faces.append(np.array(img, 'uint8'))
                ids.append(int(f.split('.')[1]))
            except: pass
            
        if faces:
            recognizer.train(faces, np.array(ids))
            recognizer.write(f'{TRAINER_FOLDER}/trainer.yml')
            return jsonify({'message': f'Neural model trained successfully on {len(faces)} face samples!'})
        else:
            return jsonify({'error': 'No valid face image samples found.'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500


