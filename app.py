from flask import Flask, render_template, render_template_string, request, redirect, url_for, session, flash, send_file, Response, jsonify, send_from_directory
from flask_mail import Mail, Message
import sqlite3
import os
import random
import string
import cv2
import numpy as np
import time
from PIL import Image
from werkzeug.utils import secure_filename
from datetime import datetime
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import landscape, A4
from reportlab.lib.utils import ImageReader 
from io import BytesIO
import base64
import qrcode 
import hashlib 
import PyPDF2
import pytesseract # AI Medical OCR
from twilio.rest import Client # Twilio SMS & WhatsApp Integration

# --- CONFIGURE TESSERACT PATH (For Windows Users) ---
if os.name == 'nt':
    pytesseract.pytesseract.tesseract_cmd = os.environ.get(
        'TESSERACT_PATH', r'C:\Program Files\Tesseract-OCR\tesseract.exe'
    )

from dotenv import load_dotenv
load_dotenv()

app = Flask(__name__)

# --- CONFIGURATION & SECURITY ---
app.secret_key = os.environ.get('SECRET_KEY', 'supersecretkey_default_for_dev')

@app.after_request
def add_header(response):
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response

# --- EMAIL CONFIGURATION ---
app.config['MAIL_SERVER'] = os.environ.get('MAIL_SERVER', 'smtp.gmail.com')
app.config['MAIL_PORT'] = int(os.environ.get('MAIL_PORT', 465))
app.config['MAIL_USERNAME'] = os.environ.get('MAIL_USER', '')
app.config['MAIL_PASSWORD'] = os.environ.get('MAIL_PASS', '').replace(' ', '') if os.environ.get('MAIL_PASS') else ''
app.config['MAIL_USE_TLS'] = False
app.config['MAIL_USE_SSL'] = True
app.config['MAIL_DEFAULT_SENDER'] = os.environ.get('MAIL_USER', 'noreply@collegeerp.com')
mail = Mail(app)

# --- TWILIO SMS CONFIGURATION ---
TWILIO_ACCOUNT_SID = os.environ.get('TWILIO_ACCOUNT_SID', '')
TWILIO_AUTH_TOKEN = os.environ.get('TWILIO_AUTH_TOKEN', '')
TWILIO_SMS_FROM = os.environ.get('TWILIO_SMS_FROM', '')

def send_whatsapp_alert(parent_phone, student_name, alert_type, extra_info=""):
    """
    Sends automated SMS notifications to parents via Twilio.
    (Kept function name as send_whatsapp_alert to prevent breaking other routes)
    """
    try:
        if not parent_phone or parent_phone == '9999999999':
            return # Skip default/dummy numbers unless configured
            
        client = Client(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
        
        if alert_type == 'attendance':
            message_body = f"📢 NSDC ERP Update: Your child {student_name} was successfully marked PRESENT via Face ID attendance today at {datetime.now().strftime('%H:%M:%S')}."
        elif alert_type == 'fee_paid':
            message_body = f"✅ NSDC ERP Update: Fee payment of Rs. {extra_info} for {student_name} has been successfully processed and verified."
        else:
            message_body = f"📢 NSDC ERP Notification regarding {student_name}."

        message = client.messages.create(
            from_=TWILIO_SMS_FROM,
            to=parent_phone,
            body=message_body
        )
        print(f"✅ Twilio SMS sent successfully. SID: {message.sid}")
    except Exception as e:
        print(f"❌ Twilio Alert Error: {e}")

# --- FOLDER SETUP ---
UPLOAD_FOLDER = 'static/notes'
PROFILE_FOLDER = 'static/profiles'
DATASET_FOLDER = 'dataset'
TRAINER_FOLDER = 'trainer'
DOC_FOLDER = 'static/documents'
WATERMARK_FOLDER = 'static/watermarked'

app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
app.config['PROFILE_FOLDER'] = PROFILE_FOLDER
app.config['DOC_FOLDER'] = DOC_FOLDER
app.config['WATERMARK_FOLDER'] = WATERMARK_FOLDER

for folder in [UPLOAD_FOLDER, PROFILE_FOLDER, DATASET_FOLDER, TRAINER_FOLDER, DOC_FOLDER, WATERMARK_FOLDER]:
    os.makedirs(folder, exist_ok=True)

DATABASE = 'attendance.db'

# --- XP STORE ITEMS CONFIGURATION ---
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

# --- TRANSLATIONS ---
TRANSLATIONS = {
    'en': {'title': 'Parent Portal', 'welcome': 'Welcome Parent of', 'att': 'Attendance', 'fee': 'Fee Dues', 'marks': 'Marks', 'pay': 'Pay Fees', 'logout': 'Logout', 'status': 'Status', 'safe': 'Good Standing', 'risk': 'At Risk'},
    'te': {'title': 'తల్లిదండ్రుల పోర్టల్', 'welcome': 'స్వాగతం, తల్లిదండ్రులు', 'att': 'హాజరు శాతం', 'fee': 'పెండింగ్ ఫీజు', 'మార్కులు': 'మార్కులు', 'pay': 'ఫీజు చెల్లించండి', 'logout': 'లాగ్ అవుట్', 'status': 'స్థితి', 'safe': 'సురక్షితం', 'risk': 'ప్రమాదం'},
    'hi': {'title': 'अभिभावक पोर्टल', 'welcome': 'स्वागत है अभिभावक', 'att': 'उपस्थिति', 'fee': 'बकाया शुल्क', 'marks': 'अंक', 'pay': 'शुल्क भरें', 'logout': 'लॉग आउट', 'status': 'स्थिति', 'safe': 'सुरक्षित', 'risk': 'जोखिम'}
}

# --- PAYMENT GATEWAY HTML INLINE TEMPLATE ---
PAYMENT_GATEWAY_HTML = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>NSDC PayGateway | Secure Checkout</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <style>
        :root { --primary: #0f172a; --accent: #4f46e5; --bg-body: #f8fafc; --surface: #ffffff; --border: #e2e8f0; --text-main: #1e293b; --text-muted: #64748b; --success: #10b981; }
        body { font-family: 'Plus Jakarta Sans', sans-serif; background-color: var(--bg-body); margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; color: var(--text-main); }
        .checkout-card { background: var(--surface); width: 100%; max-width: 480px; border-radius: 20px; box-shadow: 0 20px 40px rgba(0, 0, 0, 0.08); border: 1px solid var(--border); overflow: hidden; }
        .checkout-header { background: var(--primary); color: white; padding: 25px; text-align: center; }
        .amount-badge { background: rgba(255, 255, 255, 0.1); padding: 10px 20px; border-radius: 12px; font-size: 1.5rem; font-weight: 700; display: inline-block; margin-top: 10px; }
        .tab-buttons { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 25px; }
        .tab-btn { padding: 12px 5px; background: #f1f5f9; border: 1px solid var(--border); border-radius: 10px; cursor: pointer; font-weight: 600; font-size: 0.85rem; color: var(--text-muted); display: flex; flex-direction: column; align-items: center; gap: 6px; transition: 0.2s; }
        .tab-btn.active { background: var(--accent); color: white; border-color: var(--accent); box-shadow: 0 4px 12px rgba(79, 70, 229, 0.3); }
        .pay-method-content { display: none; }
        .pay-method-content.active { display: block; }
        input, select { width: 100%; padding: 12px; margin: 8px 0 16px; border: 1px solid var(--border); border-radius: 8px; box-sizing: border-box; font-family: inherit; }
        .btn-pay { width: 100%; padding: 15px; background: var(--success); color: white; border: none; border-radius: 12px; font-size: 1rem; font-weight: 700; cursor: pointer; transition: 0.2s; display: flex; justify-content: center; align-items: center; gap: 10px; margin-top: 20px; }
        .btn-pay:hover { background: #059669; transform: translateY(-1px); }
        .qr-placeholder { text-align: center; padding: 15px; background: #f8fafc; border: 2px dashed var(--border); border-radius: 12px; margin-bottom: 15px; }
    </style>
</head>
<body>

<div class="checkout-card">
    <div class="checkout-header">
        <div style="font-size: 0.85rem; text-transform: uppercase; letter-spacing: 1px; opacity: 0.8;">NSDC Payment Portal</div>
        <h3 style="margin: 5px 0 0;">{{ semester }} Tuition Fee</h3>
        <div class="amount-badge">₹{{ amount }}</div>
    </div>

    <div class="checkout-body" style="padding: 30px;">
        <label style="font-size: 0.85rem; font-weight: 700; color: var(--text-muted); display: block; margin-bottom: 10px;">SELECT PAYMENT METHOD</label>
        
        <div class="tab-buttons">
            <button type="button" class="tab-btn active" onclick="setTab('upi', this)">
                <i class="fas fa-qrcode" style="font-size: 1.2rem;"></i> UPI / QR
            </button>
            <button type="button" class="tab-btn" onclick="setTab('card', this)">
                <i class="fas fa-credit-card" style="font-size: 1.2rem;"></i> Card
            </button>
            <button type="button" class="tab-btn" onclick="setTab('netbanking', this)">
                <i class="fas fa-university" style="font-size: 1.2rem;"></i> Net Banking
            </button>
        </div>

        <form action="{{ url_for('process_payment') }}" method="POST" id="payForm">
            <input type="hidden" name="semester" value="{{ semester }}">
            <input type="hidden" name="amount" value="{{ amount }}">
            <input type="hidden" name="payment_method" id="payment_method_input" value="UPI">

            <!-- UPI METHOD -->
            <div id="method-upi" class="pay-method-content active">
                <div class="qr-placeholder">
                    <img src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=upi://pay?pa=nsdc@upi%26pn=NSDC%26am={{ amount }}" alt="UPI QR">
                    <p style="margin: 8px 0 0; font-size: 0.8rem; color: var(--text-muted);">Scan with Google Pay, PhonePe, or Paytm</p>
                </div>
                <label style="font-size: 0.85rem; font-weight: 600;">Or enter VPA / UPI ID</label>
                <input type="text" placeholder="username@upi">
            </div>

            <!-- CARD METHOD -->
            <div id="method-card" class="pay-method-content">
                <label style="font-size: 0.85rem; font-weight: 600;">Cardholder Name</label>
                <input type="text" placeholder="John Doe">
                
                <label style="font-size: 0.85rem; font-weight: 600;">Card Number</label>
                <input type="text" placeholder="4532 •••• •••• 8892" maxlength="19">
                
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
                    <div>
                        <label style="font-size: 0.85rem; font-weight: 600;">Expiry Date</label>
                        <input type="text" placeholder="MM/YY">
                    </div>
                    <div>
                        <label style="font-size: 0.85rem; font-weight: 600;">CVV</label>
                        <input type="password" placeholder="•••" maxlength="4">
                    </div>
                </div>
            </div>

            <!-- NET BANKING METHOD -->
            <div id="method-netbanking" class="pay-method-content">
                <label style="font-size: 0.85rem; font-weight: 600;">Select Bank</label>
                <select>
                    <option>State Bank of India (SBI)</option>
                    <option>HDFC Bank</option>
                    <option>ICICI Bank</option>
                    <option>Axis Bank</option>
                    <option>Kotak Mahindra Bank</option>
                </select>
            </div>

            <button type="submit" class="btn-pay" id="payBtn">
                <i class="fas fa-lock"></i> Pay ₹{{ amount }} Now
            </button>
            
            <a href="{{ url_for('student_dashboard') }}" style="display: block; text-align: center; margin-top: 15px; font-size: 0.85rem; color: var(--text-muted); text-decoration: none;">Cancel Payment</a>
        </form>
    </div>
</div>

<script>
    function setTab(method, btn) {
        document.querySelectorAll('.tab-btn').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.pay-method-content').forEach(el => el.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById('method-' + method).classList.add('active');
        
        const labels = {
            'upi': 'UPI',
            'card': 'Credit/Debit Card',
            'netbanking': 'Net Banking'
        };
        document.getElementById('payment_method_input').value = labels[method];
    }
</script>
</body>
</html>
"""

# --- PAYMENT SUCCESS CONFIRMATION HTML ---
PAYMENT_SUCCESS_HTML = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Payment Successful | NSDC</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <style>
        body { font-family: 'Plus Jakarta Sans', sans-serif; background: #f0fdf4; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; }
        .success-card { background: white; width: 100%; max-width: 450px; padding: 40px; border-radius: 20px; box-shadow: 0 15px 35px rgba(16, 185, 129, 0.12); border: 1px solid #bbf7d0; text-align: center; }
        .icon-box { width: 80px; height: 80px; background: #d1fae5; color: #10b981; border-radius: 50%; display: flex; justify-content: center; align-items: center; font-size: 2.5rem; margin: 0 auto 20px; }
        .details-table { width: 100%; text-align: left; margin: 25px 0; font-size: 0.9rem; border-collapse: collapse; }
        .details-table td { padding: 10px 0; border-bottom: 1px solid #f1f5f9; }
        .details-table td:last-child { text-align: right; font-weight: 700; color: #1e293b; }
        .btn { display: inline-flex; justify-content: center; align-items: center; gap: 8px; width: 100%; padding: 14px; border-radius: 10px; text-decoration: none; font-weight: 700; transition: 0.2s; box-sizing: border-box; margin-bottom: 10px; }
        .btn-success { background: #10b981; color: white; }
        .btn-outline { background: #f8fafc; color: #475569; border: 1px solid #cbd5e1; }
    </style>
</head>
<body>
    <div class="success-card">
        <div class="icon-box"><i class="fas fa-check-circle"></i></div>
        <h2 style="margin: 0; color: #065f46;">Payment Successful!</h2>
        <p style="color: #64748b; font-size: 0.9rem; margin-top: 5px;">Your tuition fee payment has been recorded and an automatic receipt email/SMS has been dispatched.</p>

        <table class="details-table">
            <tr><td>Transaction ID</td><td>{{ tid }}</td></tr>
            <tr><td>Student Roll</td><td>{{ roll }}</td></tr>
            <tr><td>Semester</td><td>{{ semester }}</td></tr>
            <tr><td>Amount Paid</td><td style="color: #059669;">₹{{ amount }}</td></tr>
            <tr><td>Payment Mode</td><td>{{ payment_method }}</td></tr>
            <tr><td>Date & Time</td><td>{{ date_now }}</td></tr>
        </table>

        <a href="{{ url_for('download_receipt', id=txn_db_id) }}" class="btn btn-success">
            <i class="fas fa-file-pdf"></i> Download Receipt PDF
        </a>
        <a href="{{ url_for('student_dashboard') }}" class="btn btn-outline">
            <i class="fas fa-arrow-left"></i> Return to Dashboard
        </a>
    </div>
</body>
</html>
"""

# --- DATABASE FUNCTIONS ---
def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Core User Tables
    conn.execute('''CREATE TABLE IF NOT EXISTS users (
        roll_number TEXT PRIMARY KEY, name TEXT, password TEXT, role TEXT, fee INTEGER, email TEXT, phone TEXT, address TEXT, profile_pic TEXT,
        xp INTEGER DEFAULT 0, level INTEGER DEFAULT 1, subject TEXT, branch TEXT, year TEXT)''')
    
    conn.execute('''CREATE TABLE IF NOT EXISTS parents (
        parent_id TEXT PRIMARY KEY, student_roll TEXT, password TEXT, phone TEXT)''')
    
    # Academic Tables
    conn.execute('CREATE TABLE IF NOT EXISTS attendance (roll_no TEXT, date TEXT, time TEXT)')
    conn.execute('CREATE TABLE IF NOT EXISTS marks (roll_number TEXT, semester TEXT, subject TEXT, score INTEGER)')
    conn.execute('CREATE TABLE IF NOT EXISTS semester_fees (id INTEGER PRIMARY KEY AUTOINCREMENT, roll_number TEXT, semester TEXT, total_fee INTEGER, paid_fee INTEGER)')
    conn.execute('CREATE TABLE IF NOT EXISTS fee_history (id INTEGER PRIMARY KEY AUTOINCREMENT, roll_number TEXT, amount INTEGER, transaction_id TEXT, date_paid TEXT, status TEXT)')
    
    # Utilities
    conn.execute('CREATE TABLE IF NOT EXISTS leaves (id INTEGER PRIMARY KEY AUTOINCREMENT, roll_number TEXT, name TEXT, reason TEXT, from_date TEXT, to_date TEXT, status TEXT DEFAULT "Pending")')
    conn.execute('CREATE TABLE IF NOT EXISTS notices (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, message TEXT, date_posted TEXT)')
    conn.execute('CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, filename TEXT, uploaded_date TEXT, subject TEXT, author TEXT)')
    conn.execute('''CREATE TABLE IF NOT EXISTS grievances (
        id INTEGER PRIMARY KEY AUTOINCREMENT, roll_number TEXT, message TEXT, date_posted TEXT, is_anonymous INTEGER, status TEXT DEFAULT "Open")''')
    conn.execute('''CREATE TABLE IF NOT EXISTS documents (
        id INTEGER PRIMARY KEY AUTOINCREMENT, roll_number TEXT, doc_type TEXT, filename TEXT, status TEXT DEFAULT "Pending", upload_date TEXT)''')
    
    # Redemptions Table for Store
    conn.execute('CREATE TABLE IF NOT EXISTS redemptions (id INTEGER PRIMARY KEY AUTOINCREMENT, roll_number TEXT, item_name TEXT, cost INTEGER, date_redeemed TEXT)')

    # Event Tables
    conn.execute('''CREATE TABLE IF NOT EXISTS events (
        id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, description TEXT, date TEXT, time TEXT, venue TEXT, total_seats INTEGER, available_seats INTEGER)''')
    conn.execute('''CREATE TABLE IF NOT EXISTS event_registrations (
        id INTEGER PRIMARY KEY AUTOINCREMENT, event_id INTEGER, student_roll TEXT, registered_at TEXT)''')

    # Quiz
    conn.execute('CREATE TABLE IF NOT EXISTS quiz_results (id INTEGER PRIMARY KEY AUTOINCREMENT, roll_number TEXT, name TEXT, subject TEXT, score INTEGER, total INTEGER, date_taken TEXT)')
    conn.execute('CREATE TABLE IF NOT EXISTS quiz_questions (id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT, option_a TEXT, option_b TEXT, option_c TEXT, correct_option TEXT, subject TEXT, author TEXT)')

    # PLACEMENT CELL TABLES
    conn.execute('''CREATE TABLE IF NOT EXISTS jobs (
        id INTEGER PRIMARY KEY AUTOINCREMENT, company TEXT, title TEXT, package TEXT, deadline TEXT, description TEXT, date_posted TEXT)''')
    conn.execute('''CREATE TABLE IF NOT EXISTS job_applications (
        id INTEGER PRIMARY KEY AUTOINCREMENT, job_id INTEGER, student_roll TEXT, applied_at TEXT, status TEXT DEFAULT "Under Review")''')

    # BLOCKCHAIN CERTIFICATE LEDGER
    conn.execute('''CREATE TABLE IF NOT EXISTS certificate_ledger (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        roll_number TEXT, 
        cert_type TEXT, 
        cert_hash TEXT UNIQUE, 
        issued_date TEXT)''')

    # AUTO-EXAM GENERATOR BANK
    conn.execute('''CREATE TABLE IF NOT EXISTS exam_bank (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        subject TEXT, 
        question_text TEXT, 
        difficulty TEXT, 
        marks INTEGER, 
        author TEXT)''')

    # --- MIGRATIONS ---
    try: cursor.execute("ALTER TABLE users ADD COLUMN xp INTEGER DEFAULT 0")
    except: pass
    try: cursor.execute("ALTER TABLE users ADD COLUMN level INTEGER DEFAULT 1")
    except: pass
    try: cursor.execute("ALTER TABLE users ADD COLUMN subject TEXT")
    except: pass
    try: cursor.execute("ALTER TABLE users ADD COLUMN branch TEXT")
    except: pass
    try: cursor.execute("ALTER TABLE users ADD COLUMN year TEXT")
    except: pass
    try: cursor.execute("ALTER TABLE quiz_questions ADD COLUMN subject TEXT")
    except: pass
    try: cursor.execute("ALTER TABLE quiz_questions ADD COLUMN author TEXT")
    except: pass
    try: cursor.execute("ALTER TABLE notes ADD COLUMN subject TEXT")
    except: pass
    try: cursor.execute("ALTER TABLE notes ADD COLUMN author TEXT")
    except: pass
    
    # NEW MIGRATIONS FOR LEAVES
    try: cursor.execute("ALTER TABLE leaves ADD COLUMN document TEXT")
    except: pass
    try: cursor.execute("ALTER TABLE leaves ADD COLUMN ai_analysis TEXT")
    except: pass

    # Auto-generate Parent Accounts
    students = conn.execute("SELECT roll_number FROM users WHERE role='student'").fetchall()
    for s in students:
        pid = "P" + s['roll_number']
        exists = conn.execute("SELECT * FROM parents WHERE parent_id=?", (pid,)).fetchone()
        if not exists:
            conn.execute("INSERT INTO parents (parent_id, student_roll, password, phone) VALUES (?, ?, ?, ?)", (pid, s['roll_number'], 'parent123', '+919392701288'))
    
    conn.commit()
    conn.close()

init_db()

# --- GAMIFICATION ENGINE ---
LEVEL_THRESHOLDS = {1: 100, 2: 300, 3: 600, 4: 1000, 5: 1500, 6: 2100, 7: 3000}

def add_xp(roll_number, points):
    try:
        conn = get_db_connection()
        user = conn.execute("SELECT xp, level, name FROM users WHERE roll_number=?", (roll_number,)).fetchone()
        
        if user:
            current_xp = user['xp'] if user['xp'] else 0
            current_level = user['level'] if user['level'] else 1
            new_xp = current_xp + points
            
            # Check Level Up
            next_level_req = LEVEL_THRESHOLDS.get(current_level, 99999)
            new_level = current_level
            
            if new_xp >= next_level_req:
                new_level += 1
                print(f"🎉 LEVEL UP: {user['name']} is now Level {new_level}")

            conn.execute("UPDATE users SET xp=?, level=? WHERE roll_number=?", (new_xp, new_level, roll_number))
            conn.commit()
        conn.close()
    except Exception as e:
        print(f"Gamification Error: {e}")

# --- AI MEDICAL OCR FUNCTION ---
def analyze_medical_certificate(image_path):
    try:
        text = pytesseract.image_to_string(Image.open(image_path)).lower()
        medical_keywords = ['doctor', 'hospital', 'clinic', 'medical', 'fever', 'rest', 'sick', 'viral', 'prescription', 'symptoms', 'dr.', 'mbbs', 'health']
        found_keywords = [kw for kw in medical_keywords if kw in text]
        
        if len(found_keywords) >= 2:
            return "Auto-Approved", f"AI verified medical terms: {', '.join(found_keywords)}"
        else:
            return "Pending", "AI could not find enough medical keywords. Manual review needed."
    except Exception as e:
        return "Pending", f"AI Scan Failed: Install Tesseract-OCR software to enable AI vision."

# --- HELPER: STEGANOGRAPHY ---
def encode_image(img, msg):
    length = len(msg)
    if length > 255: return None 
    encoded = img.copy()
    width, height = img.size
    pixels = encoded.load()
    r, g, b = pixels[0, 0]
    encoded.putpixel((0, 0), (length, g, b)) 
    index = 0
    for y in range(height):
        for x in range(width):
            if x == 0 and y == 0: continue 
            if index < length:
                r, g, b = pixels[x, y]
                ascii_val = ord(msg[index])
                encoded.putpixel((x, y), (ascii_val, g, b))
                index += 1
            else:
                return encoded
    return encoded

# --- HELPER: AI TEXT SUMMARIZER ---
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

# --- AUTH ROUTES ---

@app.route('/')
def home():
    if 'user_id' in session:
        role = session.get('role')
        if role == 'admin': return redirect(url_for('admin_dashboard'))
        elif role == 'teacher': return redirect(url_for('teacher_dashboard'))
        elif role == 'parent': return redirect(url_for('parent_dashboard'))
        else: return redirect(url_for('student_dashboard'))
    
    num1 = random.randint(1, 10); num2 = random.randint(1, 10); operator = random.choice(['+', '*', '-'])
    if operator == '+': answer = num1 + num2
    elif operator == '*': answer = num1 * num2
    else: answer = num1 - num2
    session['captcha_answer'] = str(answer)
    captcha_question = f"{num1} {operator} {num2} = ?"
    return render_template('login.html', captcha_question=captcha_question)

@app.route('/login', methods=['POST'])
def login():
    user_answer = request.form.get('captcha', '').strip()
    real_answer = session.get('captcha_answer')
    if user_answer != real_answer: 
        flash('❌ Incorrect Math Answer!', 'danger')
        return redirect(url_for('home'))

    user_id = request.form['user_id'].strip()
    password = request.form['password']
    conn = get_db_connection()

    # Parent Login
    if user_id.lower().startswith('p'):
        parent = conn.execute('SELECT * FROM parents WHERE parent_id = ? AND password = ?', (user_id.upper(), password)).fetchone()
        if parent:
            session['user_id'] = parent['parent_id']
            session['student_roll'] = parent['student_roll']
            session['role'] = 'parent'
            child = conn.execute("SELECT name, profile_pic FROM users WHERE roll_number=?", (parent['student_roll'],)).fetchone()
            session['name'] = "Parent of " + (child['name'] if child else "Student")
            session['profile_pic'] = child['profile_pic'] if child else 'default.png'
            conn.close()
            return redirect(url_for('parent_dashboard'))

    # User Login
    user = conn.execute('SELECT * FROM users WHERE roll_number = ? AND password = ?', (user_id, password)).fetchone()
    conn.close()
    if user:
        session['user_id'] = user['roll_number']
        session['name'] = user['name']
        session['role'] = user['role']
        session['subject'] = user['subject'] if user['subject'] else 'General' # Store Subject for Teachers
        session['profile_pic'] = user['profile_pic'] if user['profile_pic'] else 'default.png'
        session.pop('captcha_answer', None) 
        
        # ROUTING LOGIC
        if user['role'] == 'admin': return redirect(url_for('admin_dashboard'))
        if user['role'] == 'teacher': return redirect(url_for('teacher_dashboard')) 
        return redirect(url_for('student_dashboard'))
    
    flash('Invalid Credentials', 'danger')
    return redirect(url_for('home'))

# --- FORGOT PASSWORD 2-STEP OTP ---
@app.route('/forgot_password', methods=['GET', 'POST'])
def forgot_password():
    if request.args.get('reset') == 'true':
        session.pop('reset_otp', None)
        session.pop('reset_user_id', None)
        return redirect(url_for('forgot_password'))

    step = 2 if 'reset_otp' in session else 1

    if request.method == 'POST':
        if 'send_otp' in request.form:
            user_id = request.form.get('user_id').strip()
            email = request.form.get('email').strip()
            conn = get_db_connection()
            user = conn.execute("SELECT * FROM users WHERE roll_number=? AND email=?", (user_id, email)).fetchone()
            conn.close()

            if user:
                otp = str(random.randint(100000, 999999))
                session['reset_otp'] = otp
                session['reset_user_id'] = user_id
                try:
                    msg = Message("Password Reset OTP - NSDC ERP", sender=app.config['MAIL_USERNAME'], recipients=[email])
                    msg.body = f"Hello {user['name']},\n\nYour OTP for password reset is: {otp}\n\nIf you did not request this, please ignore this email.\n\nRegards,\nNSDC IT Admin"
                    mail.send(msg)
                    flash("OTP sent successfully! Please check your email.", "success")
                    step = 2
                except:
                    flash("Failed to send email. Check your internet/SMTP config.", "danger")
            else:
                flash("Invalid Roll Number or Email combination. Try again.", "danger")

        elif 'verify_otp' in request.form:
            entered_otp = request.form.get('otp').strip()
            new_password = request.form.get('new_password')
            if entered_otp == session.get('reset_otp'):
                user_id = session.get('reset_user_id')
                conn = get_db_connection()
                conn.execute("UPDATE users SET password=? WHERE roll_number=?", (new_password, user_id))
                conn.execute("UPDATE parents SET password=? WHERE student_roll=?", (new_password, user_id))
                conn.commit()
                conn.close()
                session.pop('reset_otp', None)
                session.pop('reset_user_id', None)
                flash("Success! Password reset successfully. Please log in.", "success")
                return redirect(url_for('home'))
            else:
                flash("Invalid OTP. Please check the code and try again.", "danger")
                step = 2
    return render_template('forgot_password.html', step=step)

@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('home'))

# --- ADMIN ROUTES ---

@app.route('/admin')
def admin_dashboard():
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    students = conn.execute("SELECT u.*, COALESCE((SELECT total_fee FROM semester_fees WHERE roll_number = u.roll_number LIMIT 1), 0) as current_fee FROM users u WHERE u.role='student'").fetchall()
    teachers = conn.execute("SELECT * FROM users WHERE role='teacher'").fetchall() 
    leaves = conn.execute("SELECT * FROM leaves ORDER BY CASE WHEN status='Pending' THEN 1 ELSE 2 END, id DESC").fetchall()
    notices = conn.execute("SELECT * FROM notices ORDER BY id DESC").fetchall()
    grievances = conn.execute('SELECT g.*, u.name FROM grievances g LEFT JOIN users u ON g.roll_number = u.roll_number ORDER BY CASE WHEN g.status="Open" THEN 1 ELSE 2 END, g.id DESC').fetchall()
    fee_report = conn.execute("SELECT u.name, u.roll_number, COALESCE(SUM(s.total_fee), 0) as total_committed, COALESCE(SUM(s.paid_fee), 0) as total_paid FROM users u LEFT JOIN semester_fees s ON u.roll_number = s.roll_number WHERE u.role = 'student' GROUP BY u.roll_number").fetchall()
    attendance_records = conn.execute('SELECT a.roll_no, u.name, a.date, a.time FROM attendance a LEFT JOIN users u ON a.roll_no = u.roll_number ORDER BY a.date DESC, a.time DESC').fetchall()
    pending_docs = conn.execute("SELECT d.*, u.name FROM documents d LEFT JOIN users u ON d.roll_number = u.roll_number WHERE d.status='Pending' ORDER BY d.id DESC").fetchall()
    
    events = conn.execute("SELECT * FROM events ORDER BY date").fetchall()

    jobs = conn.execute("SELECT * FROM jobs ORDER BY id DESC").fetchall()
    try:
        job_apps = conn.execute("SELECT a.*, j.company, j.title, u.name, u.branch FROM job_applications a JOIN jobs j ON a.job_id = j.id JOIN users u ON a.student_roll = u.roll_number ORDER BY a.id DESC").fetchall()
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
    
    return render_template('admin_dashboard.html', students=students, teachers=teachers, leaves=leaves, notices=notices, fee_report=fee_report, attendance_records=attendance_records, grievances=grievances, pending_docs=pending_docs, stats_fees=stats_fees, stats_attendance=stats_attendance, stats_marks=stats_marks, events=events, jobs=jobs, job_apps=job_apps)

# --- ADMIN: TEACHER MANAGEMENT ---

@app.route('/add_teacher', methods=['POST'])
def add_teacher():
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    try:
        conn.execute("INSERT INTO users (roll_number, name, password, role, subject, email, profile_pic) VALUES (?, ?, ?, 'teacher', ?, ?, 'default.png')", 
                    (request.form['id'], request.form['name'], request.form['password'], request.form['subject'], request.form['email']))
        conn.commit()
        flash(f"Teacher {request.form['name']} added for {request.form['subject']}", "success")
    except Exception as e:
        flash(f"Error adding teacher: {e}", "danger")
    conn.close()
    return redirect(url_for('admin_dashboard'))

@app.route('/edit_teacher', methods=['POST'])
def edit_teacher():
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    try:
        if request.form['password']:
            conn.execute("UPDATE users SET name=?, subject=?, email=?, password=? WHERE roll_number=?", 
                        (request.form['name'], request.form['subject'], request.form['email'], request.form['password'], request.form['id']))
        else:
            conn.execute("UPDATE users SET name=?, subject=?, email=? WHERE roll_number=?", 
                        (request.form['name'], request.form['subject'], request.form['email'], request.form['id']))
        conn.commit()
        flash(f"Faculty details updated for {request.form['name']}.", "success")
    except Exception as e:
        flash(f"Error updating faculty: {e}", "danger")
    finally:
        conn.close()
    return redirect(url_for('admin_dashboard'))

@app.route('/remove_teacher/<string:id>')
def remove_teacher(id):
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    try:
        conn.execute("DELETE FROM users WHERE roll_number=? AND role='teacher'", (id,))
        conn.commit()
        flash(f"Faculty member {id} removed successfully.", "info")
    except Exception as e:
        flash(f"Error removing faculty: {e}", "danger")
    finally:
        conn.close()
    return redirect(url_for('admin_dashboard'))

# --- ADMIN ROUTE TO UPDATE PARENT PHONE NUMBERS ---
@app.route('/update_parent_phone', methods=['POST'])
def update_parent_phone():
    if session.get('role') != 'admin': 
        return redirect(url_for('home'))
        
    roll = request.form.get('roll_number')
    new_phone = request.form.get('phone')
    
    conn = get_db_connection()
    conn.execute("UPDATE parents SET phone=? WHERE student_roll=?", (new_phone, roll))
    conn.commit()
    conn.close()
    
    flash(f"✅ Parent phone number updated to {new_phone} for Roll No: {roll}", "success")
    return redirect(url_for('admin_dashboard'))

# --- TEACHER DASHBOARD & AUTO-EXAM GENERATOR ---
@app.route('/teacher')
def teacher_dashboard():
    if session.get('role') != 'teacher': return redirect(url_for('home'))
    conn = get_db_connection()
    
    students = conn.execute("SELECT * FROM users WHERE role='student'").fetchall()
    my_notes = conn.execute("SELECT * FROM notes WHERE author=?", (session['name'],)).fetchall()
    my_questions = conn.execute("SELECT * FROM quiz_questions WHERE author=?", (session['name'],)).fetchall()
    
    conn.close()
    return render_template('teacher_dashboard.html', students=students, my_notes=my_notes, my_questions=my_questions, subject=session['subject'])

@app.route('/add_teacher_question', methods=['POST'])
def add_teacher_question():
    if session.get('role') != 'teacher': return redirect(url_for('home'))
    conn = get_db_connection()
    conn.execute("INSERT INTO quiz_questions (question, option_a, option_b, option_c, correct_option, subject, author) VALUES (?, ?, ?, ?, ?, ?, ?)", 
                 (request.form['question'], request.form['option_a'], request.form['option_b'], request.form['option_c'], request.form['correct_option'], session['subject'], session['name']))
    conn.commit()
    conn.close()
    flash("Question added to your exam pool.", "success")
    return redirect(url_for('teacher_dashboard'))

@app.route('/upload_teacher_note', methods=['POST'])
def upload_teacher_note():
    if session.get('role') != 'teacher': return redirect(url_for('home'))
    f = request.files['file']
    if f:
        fname = secure_filename(f.filename)
        f.save(os.path.join(app.config['UPLOAD_FOLDER'], fname))
        conn = get_db_connection()
        conn.execute("INSERT INTO notes (title, filename, uploaded_date, subject, author) VALUES (?, ?, ?, ?, ?)", 
                     (request.form['title'], fname, datetime.now().strftime("%Y-%m-%d"), session['subject'], session['name']))
        conn.commit()
        conn.close()
    return redirect(url_for('teacher_dashboard'))

@app.route('/add_exam_question', methods=['POST'])
def add_exam_question():
    if session.get('role') != 'teacher': return redirect(url_for('home'))
    conn = get_db_connection()
    conn.execute("INSERT INTO exam_bank (subject, question_text, difficulty, marks, author) VALUES (?, ?, ?, ?, ?)",
                 (session['subject'], request.form['question_text'], request.form['difficulty'], int(request.form['marks']), session['name']))
    conn.commit()
    conn.close()
    flash("Question added to the Auto-Generator Bank.", "success")
    return redirect(url_for('teacher_dashboard'))

@app.route('/generate_exam_pdf', methods=['POST'])
def generate_exam_pdf():
    if session.get('role') != 'teacher': return redirect(url_for('home'))
    
    subject = session['subject']
    total_marks = int(request.form['total_marks'])
    easy_pct = int(request.form['easy_pct'])
    med_pct = int(request.form['med_pct'])
    hard_pct = int(request.form['hard_pct'])
    
    if (easy_pct + med_pct + hard_pct) != 100:
        flash("Difficulty percentages must equal exactly 100%.", "danger")
        return redirect(url_for('teacher_dashboard'))

    easy_target = (total_marks * easy_pct) // 100
    med_target = (total_marks * med_pct) // 100
    hard_target = total_marks - easy_target - med_target 
    
    conn = get_db_connection()
    
    def select_questions(difficulty, target):
        qs = conn.execute("SELECT * FROM exam_bank WHERE subject=? AND difficulty=?", (subject, difficulty)).fetchall()
        qs = [dict(q) for q in qs]
        random.shuffle(qs) 
        selected = []
        current_marks = 0
        for q in qs:
            if current_marks + q['marks'] <= target:
                selected.append(q)
                current_marks += q['marks']
        return selected

    easy_qs = select_questions("Easy", easy_target)
    med_qs = select_questions("Medium", med_target)
    hard_qs = select_questions("Hard", hard_target)
    conn.close()
    
    if not (easy_qs or med_qs or hard_qs):
        flash("Not enough questions in the bank for this subject. Add more questions first!", "danger")
        return redirect(url_for('teacher_dashboard'))

    buffer = BytesIO()
    c = canvas.Canvas(buffer, pagesize=A4)
    width, height = A4
    
    c.setFont("Helvetica-Bold", 20)
    c.drawCentredString(width/2, height-50, "New Science Degree College")
    c.setFont("Helvetica-Bold", 14)
    c.drawCentredString(width/2, height-75, f"Mid-Term Examination - 2026")
    c.setFont("Helvetica-Bold", 12)
    c.drawCentredString(width/2, height-95, f"Subject: {subject}")
    
    c.setFont("Helvetica", 11)
    c.drawString(40, height-130, "Student Name: _____________________")
    c.drawString(380, height-130, "Roll No: _______________")
    c.drawString(40, height-155, f"Max Marks: {total_marks}")
    c.drawString(380, height-155, "Time Allowed: 3 Hours")
    
    c.line(40, height-170, width-40, height-170)
    
    y_pos = height - 200
    q_num = 1
    
    def print_section(title, qs):
        nonlocal y_pos, q_num
        if not qs: return
        c.setFont("Helvetica-Bold", 12)
        c.drawString(40, y_pos, title)
        y_pos -= 25
        c.setFont("Helvetica", 11)
        for q in qs:
            text = f"Q{q_num}. {q['question_text']}"
            words = text.split()
            lines = []
            current_line = ""
            for w in words:
                if len(current_line + " " + w) < 75:
                    current_line += " " + w if current_line else w
                else:
                    lines.append(current_line)
                    current_line = w
            if current_line: lines.append(current_line)
            
            for line in lines:
                c.drawString(40, y_pos, line)
                y_pos -= 15
                
            c.setFont("Helvetica-Bold", 10)
            c.drawString(width-80, y_pos + 15, f"[{q['marks']} Marks]")
            c.setFont("Helvetica", 11)
            
            y_pos -= 15
            q_num += 1
            if y_pos < 50:
                c.showPage()
                y_pos = height - 50
        y_pos -= 15

    print_section("Section A (Easy Level)", easy_qs)
    print_section("Section B (Medium Level)", med_qs)
    print_section("Section C (Hard Level)", hard_qs)
    
    c.setFont("Helvetica-Oblique", 10)
    c.drawCentredString(width/2, 30, "*** End of Question Paper ***")
    
    c.showPage()
    c.save()
    buffer.seek(0)
    
    return send_file(buffer, as_attachment=True, download_name=f"{subject}_Exam_Paper.pdf", mimetype='application/pdf')

# --- IMPROVED FACE RECOGNITION SYSTEM ---
@app.route('/capture_face/<string:roll>')
def capture_face(roll):
    if session.get('role') != 'admin': return redirect(url_for('home'))
    cam = cv2.VideoCapture(0)
    cam.set(3, 640)
    cam.set(4, 480)
    detector = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    count = 0
    if not os.path.exists(DATASET_FOLDER): os.makedirs(DATASET_FOLDER)
    
    try:
        while True:
            ret, img = cam.read()
            if not ret: break
            gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
            gray = clahe.apply(gray)
            faces = detector.detectMultiScale(gray, 1.3, 5, minSize=(50, 50))
            for (x, y, w, h) in faces:
                count += 1
                cv2.imwrite(f"{DATASET_FOLDER}/User.{roll}.{count}.jpg", gray[y:y+h, x:x+w])
                cv2.rectangle(img, (x, y), (x+w, y+h), (0, 255, 0), 2)
                cv2.putText(img, f"Captured: {count}/50", (x, y-10), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)
            cv2.imshow('Capturing Face Data', img)
            if cv2.waitKey(100) & 0xff == 27 or count >= 50: break
    finally:
        cam.release()
        cv2.destroyAllWindows()
        
    flash(f"Captured {count} high-quality samples for Roll No: {roll}.", "success")
    return redirect(url_for('admin_dashboard'))

@app.route('/train_model')
def train_model():
    if session.get('role') != 'admin': return redirect(url_for('home'))
    recognizer = cv2.face.LBPHFaceRecognizer_create()
    if not os.path.exists(DATASET_FOLDER) or not os.listdir(DATASET_FOLDER):
        flash("Dataset empty! Capture faces first.", "warning")
        return redirect(url_for('admin_dashboard'))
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
        flash(f"Model trained on {len(faces)} images.", "success")
    else:
        flash("No valid images found.", "danger")
    return redirect(url_for('admin_dashboard'))

@app.route('/start_attendance')
def start_attendance():
    if not os.path.exists(f'{TRAINER_FOLDER}/trainer.yml'):
        flash("Train model first!", "warning")
        return redirect('http://localhost:5173/admin/attendance' if request.referrer and '5173' in request.referrer else url_for('admin_dashboard'))
    try:
        recognizer = cv2.face.LBPHFaceRecognizer_create()
        recognizer.read(f'{TRAINER_FOLDER}/trainer.yml')
    except:
        flash("Model file corrupted. Retrain model.", "danger")
        return redirect('http://localhost:5173/admin/attendance' if request.referrer and '5173' in request.referrer else url_for('admin_dashboard'))
    
    face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    cam = cv2.VideoCapture(0)
    cam.set(3, 640)
    cam.set(4, 480)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8,8))
    conn = get_db_connection()
    font = cv2.FONT_HERSHEY_SIMPLEX
    consecutive_hits = 0
    last_id = None
    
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
                            
                            # Automatically Dispatch Twilio WhatsApp/SMS Alert to Parent
                            parent_rec = conn.execute("SELECT phone FROM parents WHERE student_roll=?", (student_roll,)).fetchone()
                            if parent_rec and parent_rec['phone']:
                                send_whatsapp_alert(parent_rec['phone'], name, 'attendance')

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
    
    if request.referrer and '5173' in request.referrer:
        return redirect('http://localhost:5173/admin/attendance')
    return redirect(url_for('teacher_dashboard') if session.get('role') == 'teacher' else url_for('admin_dashboard'))

# --- MANUAL DATE-WISE ATTENDANCE ---
@app.route('/manual_attendance', methods=['POST'])
def manual_attendance():
    if session.get('role') not in ['admin', 'teacher']: 
        return redirect(url_for('home'))
        
    date_str = request.form.get('attendance_date')
    present_students = request.form.getlist('present_students') # Gets all checked checkboxes
    
    if not date_str:
        flash("Please select a date.", "danger")
        return redirect(url_for('teacher_dashboard'))
        
    conn = get_db_connection()
    
    # 1. First, clear all existing records for this specific date 
    # (so if a teacher unchecks a box, the student is marked absent)
    conn.execute("DELETE FROM attendance WHERE date=?", (date_str,))
    
    # 2. Insert the new present students for that date
    for roll in present_students:
        conn.execute("INSERT INTO attendance (roll_no, date, time) VALUES (?, ?, ?)", 
                     (roll, date_str, "Manual Update"))
                     
    conn.commit()
    conn.close()
    
    flash(f"✅ Date-wise attendance successfully saved for {date_str}!", "success")
    return redirect(url_for('teacher_dashboard') if session['role'] == 'teacher' else url_for('admin_dashboard'))


# --- EVENT MANAGEMENT ROUTES ---
@app.route('/create_event', methods=['POST'])
def create_event():
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    try:
        conn.execute("INSERT INTO events (title, description, date, time, venue, total_seats, available_seats) VALUES (?, ?, ?, ?, ?, ?, ?)",
                     (request.form['title'], request.form['description'], request.form['date'], request.form['time'], request.form['venue'], int(request.form['seats']), int(request.form['seats'])))
        conn.commit()
        flash("Event created successfully!", "success")
    except sqlite3.OperationalError:
        flash("Database Error: 'events' table missing. Restart app.", "danger")
    conn.close()
    return redirect(url_for('admin_dashboard'))

@app.route('/view_registrations/<int:event_id>')
def view_registrations(event_id):
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    try:
        regs = conn.execute("SELECT r.*, u.name FROM event_registrations r LEFT JOIN users u ON r.student_roll = u.roll_number WHERE r.event_id=?", (event_id,)).fetchall()
        event = conn.execute("SELECT title FROM events WHERE id=?", (event_id,)).fetchone()
        conn.close()
        html = f"<h1>Registrations for {event['title']}</h1><ul>"
        for r in regs: html += f"<li>{r['name']} ({r['student_roll']}) - Registered: {r['registered_at']}</li>"
        html += "</ul><br><a href='/admin'>Back</a>"
        return html
    except: return "Error loading registrations."

@app.route('/register_event/<int:event_id>')
def register_event(event_id):
    if session.get('role') != 'student': return redirect(url_for('home'))
    roll = session['user_id']
    conn = get_db_connection()
    exists = conn.execute("SELECT * FROM event_registrations WHERE event_id=? AND student_roll=?", (event_id, roll)).fetchone()
    if exists:
        flash("Already registered for this event!", "warning")
        return redirect(url_for('student_dashboard'))
    event = conn.execute("SELECT * FROM events WHERE id=?", (event_id,)).fetchone()
    if event and event['available_seats'] > 0:
        conn.execute("INSERT INTO event_registrations (event_id, student_roll, registered_at) VALUES (?, ?, ?)", (event_id, roll, datetime.now().strftime("%Y-%m-%d")))
        conn.execute("UPDATE events SET available_seats = available_seats - 1 WHERE id=?", (event_id,))
        conn.commit()
        add_xp(roll, 30)
        flash("✅ Successfully registered! You earned +30 XP.", "success")
    else: flash("❌ Registration Failed: House Full!", "danger")
    conn.close()
    return redirect(url_for('student_dashboard'))

# --- PLACEMENT CELL ROUTES ---
@app.route('/add_job', methods=['POST'])
def add_job():
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    conn.execute("INSERT INTO jobs (company, title, package, deadline, description, date_posted) VALUES (?, ?, ?, ?, ?, ?)",
                (request.form['company'], request.form['title'], request.form['package'], request.form['deadline'], request.form['description'], datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    conn.close()
    flash("Job posted successfully to the Placement Board!", "success")
    return redirect(url_for('admin_dashboard'))

@app.route('/apply_job/<int:job_id>')
def apply_job(job_id):
    if session.get('role') != 'student': return redirect(url_for('home'))
    roll = session['user_id']
    conn = get_db_connection()
    
    present_days = conn.execute("SELECT COUNT(DISTINCT date) FROM attendance WHERE roll_no = ?", (roll,)).fetchone()[0]
    attendance = min(int((present_days / 30) * 100), 100) if present_days else 0
    
    if attendance < 75:
        flash("❌ Not Eligible: You need at least 75% attendance to apply for placements.", "danger")
    else:
        exists = conn.execute("SELECT * FROM job_applications WHERE job_id=? AND student_roll=?", (job_id, roll)).fetchone()
        if not exists:
            conn.execute("INSERT INTO job_applications (job_id, student_roll, applied_at) VALUES (?, ?, ?)", (job_id, roll, datetime.now().strftime("%Y-%m-%d")))
            conn.commit()
            add_xp(roll, 50) 
            flash("✅ Successfully applied! You earned +50 XP.", "success")
        else:
            flash("You have already applied for this role.", "warning")
            
    conn.close()
    return redirect(url_for('student_dashboard'))

@app.route('/update_job_status/<int:app_id>/<string:status>')
def update_job_status(app_id, status):
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    conn.execute("UPDATE job_applications SET status=? WHERE id=?", (status, app_id))
    conn.commit()
    conn.close()
    flash(f"Application marked as {status}.", "success")
    return redirect(url_for('admin_dashboard'))


# --- ADMIN ACTIONS ---
@app.route('/add_student', methods=['POST'])
def add_student():
    if session.get('role') != 'admin': return redirect(url_for('home'))
    fname = 'default.png'
    if 'profile_pic' in request.files: 
        f = request.files['profile_pic']
        if f and f.filename != '':
            fname = secure_filename(f"{request.form['roll']}_{f.filename}")
            f.save(os.path.join(app.config['PROFILE_FOLDER'], fname))
    conn = get_db_connection()
    try:
        branch = request.form.get('branch', 'N/A')
        year = request.form.get('year', 'N/A')
        parent_phone = request.form.get('parent_phone', '+919392701288')
        
        conn.execute("INSERT INTO users (roll_number, name, password, role, fee, branch, year, profile_pic) VALUES (?, ?, ?, 'student', ?, ?, ?, ?)", 
                    (request.form['roll'], request.form['name'], request.form['password'], int(request.form['fee_amount']), branch, year, fname))
        
        for i in range(1, 7): 
            conn.execute("INSERT INTO semester_fees (roll_number, semester, total_fee, paid_fee) VALUES (?, ?, ?, 0)", 
                        (request.form['roll'], f"Sem {i}", int(request.form['fee_amount'])))
        
        conn.execute("INSERT INTO parents (parent_id, student_roll, password, phone) VALUES (?, ?, ?, ?)", 
                    ("P"+request.form['roll'], request.form['roll'], 'parent123', parent_phone))
        
        conn.commit()
        flash('Student added successfully.', 'success')
    except sqlite3.IntegrityError: flash('Error: Roll Number already exists.', 'danger')
    except Exception as e: flash(f'Error adding student: {e}', 'danger')
    finally: conn.close()
    return redirect(url_for('admin_dashboard'))

# --- ADMIN: EDIT STUDENT ROUTE ---
@app.route('/edit_student/<string:roll>', methods=['POST'])
def edit_student(roll):
    if session.get('role') != 'admin':
        return redirect(url_for('home'))
    
    conn = get_db_connection()
    try:
        name = request.form.get('name')
        email = request.form.get('email')
        phone = request.form.get('phone')
        branch = request.form.get('branch')
        year = request.form.get('year')
        fee = request.form.get('fee_amount')
        
        conn.execute("""
            UPDATE users 
            SET name=?, email=?, phone=?, branch=?, year=?, fee=? 
            WHERE roll_number=? AND role='student'
        """, (name, email, phone, branch, year, fee, roll))
        
        conn.commit()
        flash(f"✅ Student {roll} details updated successfully.", "success")
    except Exception as e:
        flash(f"❌ Error updating student: {e}", "danger")
    finally:
        conn.close()
        
    return redirect(url_for('admin_dashboard'))

@app.route('/remove_student/<string:roll>')
def remove_student(roll):
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    tables = [('users', 'roll_number'), ('marks', 'roll_number'), ('semester_fees', 'roll_number'), ('attendance', 'roll_no'), ('parents', 'student_roll'), ('documents', 'roll_number')]
    for t, col in tables: conn.execute(f"DELETE FROM {t} WHERE {col}=?", (roll,))
    conn.commit()
    conn.close()
    flash(f"Student {roll} and associated data removed.", "info")
    return redirect(url_for('admin_dashboard'))

@app.route('/post_notice', methods=['POST'])
def post_notice():
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    conn.execute("INSERT INTO notices (title, message, date_posted) VALUES (?, ?, ?)", (request.form['title'], request.form['message'], datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    conn.close()
    return redirect(url_for('admin_dashboard'))

@app.route('/update_leave/<int:id>/<string:status>')
def update_leave(id, status):
    if session.get('role') not in ['admin', 'teacher']: return redirect(url_for('home'))
    conn = get_db_connection()
    conn.execute("UPDATE leaves SET status=? WHERE id=?", (status, id))
    conn.commit()
    conn.close()
    return redirect(url_for('teacher_dashboard') if session['role'] == 'teacher' else url_for('admin_dashboard'))

@app.route('/resolve_grievance/<int:id>')
def resolve_grievance(id):
    if session.get('role') != 'admin': return redirect(url_for('home'))
    conn = get_db_connection()
    conn.execute("UPDATE grievances SET status='Resolved' WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return redirect(url_for('admin_dashboard'))

@app.route('/add_mark', methods=['POST'])
def add_mark():
    if session.get('role') not in ['admin', 'teacher']: return redirect(url_for('home'))
    conn = get_db_connection()
    conn.execute("INSERT INTO marks (roll_number, semester, subject, score) VALUES (?, ?, ?, ?)", (request.form['roll'], request.form['semester'], request.form['subject'], request.form['score']))
    conn.commit()
    conn.close()
    return redirect(url_for('teacher_dashboard') if session['role'] == 'teacher' else url_for('admin_dashboard'))

@app.route('/upload_note', methods=['POST'])
def upload_note():
    if session.get('role') not in ['admin', 'teacher']: return redirect(url_for('home'))
    f = request.files['file']
    if f:
        fname = secure_filename(f.filename)
        f.save(os.path.join(app.config['UPLOAD_FOLDER'], fname))
        conn = get_db_connection()
        conn.execute("INSERT INTO notes (title, filename, uploaded_date) VALUES (?, ?, ?)", (request.form['title'], fname, datetime.now().strftime("%Y-%m-%d")))
        conn.commit()
        conn.close()
    return redirect(url_for('teacher_dashboard') if session['role'] == 'teacher' else url_for('admin_dashboard'))

@app.route('/add_quiz_question', methods=['POST'])
def add_quiz_question():
    if session.get('role') not in ['admin', 'teacher']: return redirect(url_for('home'))
    conn = get_db_connection()
    subject = session.get('subject', 'General')
    author = session.get('name', 'Admin')
    conn.execute("INSERT INTO quiz_questions (question, option_a, option_b, option_c, correct_option, subject, author) VALUES (?, ?, ?, ?, ?, ?, ?)", 
                (request.form['question'], request.form['option_a'], request.form['option_b'], request.form['option_c'], request.form['correct_option'], subject, author))
    conn.commit()
    conn.close()
    return redirect(url_for('teacher_dashboard') if session['role'] == 'teacher' else url_for('admin_dashboard'))

@app.route('/verify_document/<int:id>/<string:action>')
def verify_document(id, action):
    if session.get('role') != 'admin': return redirect(url_for('home'))
    status = "Verified" if action == "approve" else "Rejected"
    conn = get_db_connection()
    conn.execute("UPDATE documents SET status=? WHERE id=?", (status, id))
    conn.commit()
    conn.close()
    return redirect(url_for('admin_dashboard'))

# --- STUDENT DASHBOARD ---
@app.route('/student')
def student_dashboard():
    if session.get('role') != 'student': return redirect(url_for('home'))
    roll = session['user_id']
    conn = get_db_connection()
    
    user = conn.execute("SELECT * FROM users WHERE roll_number = ?", (roll,)).fetchone()
    present_days = conn.execute("SELECT COUNT(DISTINCT date) FROM attendance WHERE roll_no = ?", (roll,)).fetchone()[0]
    attendance = min(int((present_days / 30) * 100), 100) if present_days else 0
    marks = conn.execute("SELECT * FROM marks WHERE roll_number = ?", (roll,)).fetchall()
    
    avg_score = int(sum([m['score'] for m in marks]) / len(marks)) if marks else 0
    ai_status = "Good Standing" if attendance >= 75 else "At Risk"
    ai_color = "success" if attendance >= 75 else "danger"
    notices = conn.execute("SELECT * FROM notices ORDER BY id DESC LIMIT 5").fetchall()
    sem_fees = conn.execute("SELECT * FROM semester_fees WHERE roll_number = ?", (roll,)).fetchall()
    
    if not sem_fees:
        for i in range(1, 7): conn.execute("INSERT INTO semester_fees (roll_number, semester, total_fee, paid_fee) VALUES (?, ?, ?, ?)", (roll, f"Sem {i}", 30000, 0))
        conn.commit()
        sem_fees = conn.execute("SELECT * FROM semester_fees WHERE roll_number = ?", (roll,)).fetchall()
    
    total_due = sum([(r['total_fee'] - r['paid_fee']) for r in sem_fees])
    fee_history = conn.execute("SELECT * FROM fee_history WHERE roll_number = ? ORDER BY id DESC", (roll,)).fetchall()
    my_docs = conn.execute("SELECT * FROM documents WHERE roll_number = ? ORDER BY id DESC", (roll,)).fetchall()
    leaderboard = conn.execute("SELECT name, level, xp FROM users WHERE role='student' ORDER BY xp DESC LIMIT 5").fetchall()
    
    current_level = user['level'] if user['level'] else 1
    current_xp = user['xp'] if user['xp'] else 0
    next_level_xp = LEVEL_THRESHOLDS.get(current_level, 99999)
    xp_percentage = (current_xp / next_level_xp * 100) if next_level_xp > 0 else 100
    
    my_redemptions = conn.execute("SELECT * FROM redemptions WHERE roll_number=? ORDER BY id DESC", (roll,)).fetchall()
    events = conn.execute("SELECT * FROM events WHERE date >= ? ORDER BY date", (datetime.now().strftime("%Y-%m-%d"),)).fetchall()
    my_registrations = [r['event_id'] for r in conn.execute("SELECT event_id FROM event_registrations WHERE student_roll=?", (roll,)).fetchall()]
    jobs = conn.execute("SELECT * FROM jobs ORDER BY deadline ASC").fetchall()
    
    try: my_applications = [r['job_id'] for r in conn.execute("SELECT job_id FROM job_applications WHERE student_roll=?", (roll,)).fetchall()]
    except: my_applications = []

    my_leaves = conn.execute("SELECT * FROM leaves WHERE roll_number=? ORDER BY id DESC", (roll,)).fetchall()

    conn.close()
    cache_id = random.randint(1, 1000000)
    
    return render_template('student_dashboard.html', 
                           user=user, name=user['name'], roll=roll, marks=marks, 
                           attendance=attendance, fee=total_due, sem_fees=sem_fees, 
                           notices=notices, fee_history=fee_history, ai_status=ai_status, 
                           ai_color=ai_color, my_docs=my_docs, cache_id=cache_id,
                           leaderboard=leaderboard, xp_percentage=int(xp_percentage),
                           store_items=STORE_ITEMS, my_redemptions=my_redemptions,
                           events=events, my_registrations=my_registrations,
                           avg_score=avg_score, jobs=jobs, my_applications=my_applications, my_leaves=my_leaves)

# --- STUDENT: EXAM SELECTION ---
@app.route('/student_quiz_select')
def student_quiz_select():
    if session.get('role') != 'student': return redirect(url_for('home'))
    conn = get_db_connection()
    subjects = conn.execute("SELECT DISTINCT subject FROM quiz_questions WHERE subject IS NOT NULL").fetchall()
    conn.close()
    if not subjects:
        return redirect(url_for('take_quiz'))
    return render_template('quiz_select.html', subjects=subjects)

@app.route('/start_subject_quiz/<subject>')
def start_subject_quiz(subject):
    if session.get('role') != 'student': return redirect(url_for('home'))
    conn = get_db_connection()
    qs = conn.execute("SELECT * FROM quiz_questions WHERE subject=? ORDER BY RANDOM() LIMIT 5", (subject,)).fetchall()
    conn.close()
    if not qs:
        flash(f"No questions found for {subject}", "warning")
        return redirect(url_for('student_dashboard'))
    return render_template('quiz.html', questions=qs, subject=subject)

@app.route('/take_quiz')
def take_quiz():
    conn = get_db_connection()
    qs = conn.execute("SELECT * FROM quiz_questions WHERE subject IS NULL OR subject='General' ORDER BY RANDOM() LIMIT 5").fetchall()
    conn.close()
    return render_template('quiz.html', questions=qs, subject='General Knowledge')

@app.route('/submit_quiz', methods=['POST'])
def submit_quiz():
    conn = get_db_connection()
    subject = request.form.get('subject', 'General')
    if subject == 'General' or subject == 'General Knowledge':
        qs = conn.execute("SELECT * FROM quiz_questions WHERE subject IS NULL OR subject='General'").fetchall()
    else:
        qs = conn.execute("SELECT * FROM quiz_questions WHERE subject=?", (subject,)).fetchall()

    score = 0
    total = 0
    for q in qs:
        user_ans = request.form.get(f"q{q['id']}")
        if user_ans:
            total += 1
            if user_ans == q['correct_option']:
                score += 1
    
    conn.execute("INSERT INTO quiz_results (roll_number, name, subject, score, total, date_taken) VALUES (?, ?, ?, ?, ?, ?)", 
                 (session['user_id'], session['name'], subject, score, total, datetime.now().strftime("%Y-%m-%d")))
    conn.commit()
    xp_earned = score * 10
    add_xp(session['user_id'], xp_earned)
    conn.close()
    flash(f"Quiz Submitted! Scored {score}. Earned {xp_earned} XP.", "info")
    return redirect(url_for('student_dashboard'))

# --- AI PROCTORING ROUTE ---
@app.route('/proctor_frame', methods=['POST'])
def proctor_frame():
    if session.get('role') != 'student':
        return jsonify({'status': 'error', 'message': 'Unauthorized'}), 403

    try:
        data = request.json
        image_data = data['image']
        
        # Decode the base64 image from the browser
        encoded_data = image_data.split(',')[1]
        nparr = np.frombuffer(base64.b64decode(encoded_data), np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        
        # Load your existing face detector
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)
        
        # --- AI CHEATING LOGIC ---
        face_count = len(faces)
        flag = None
        
        if face_count == 0:
            flag = "No face detected. Looking away or left the seat?"
        elif face_count > 1:
            flag = f"Multiple faces ({face_count}) detected! Possible collaboration."
            
        if flag:
            # In a full system, we would log this to a 'proctor_logs' database table
            print(f"🚨 PROCTOR ALERT (Roll {session['user_id']}): {flag}")
            return jsonify({'status': 'flagged', 'reason': flag})
            
        return jsonify({'status': 'safe'})
        
    except Exception as e:
        print(f"Proctoring Error: {e}")
        return jsonify({'status': 'error'})

# --- XP REDEMPTION ROUTE ---
@app.route('/redeem_item/<item_key>')
def redeem_item(item_key):
    if session.get('role') != 'student': return redirect(url_for('home'))
    roll = session['user_id']
    item = STORE_ITEMS.get(item_key)
    if not item: return redirect(url_for('student_dashboard'))
    conn = get_db_connection()
    user = conn.execute("SELECT xp, name FROM users WHERE roll_number=?", (roll,)).fetchone()
    if user['xp'] >= item['cost']:
        new_xp = user['xp'] - item['cost']
        conn.execute("UPDATE users SET xp=? WHERE roll_number=?", (new_xp, roll))
        conn.execute("INSERT INTO redemptions (roll_number, item_name, cost, date_redeemed) VALUES (?, ?, ?, ?)", 
                    (roll, item['name'], item['cost'], datetime.now().strftime("%Y-%m-%d")))
        conn.commit()
        flash(f"🎉 Successfully redeemed: {item['name']}! -{item['cost']} XP", "success")
    else: flash(f"❌ Insufficient XP! You need {item['cost']} XP.", "danger")
    conn.close()
    return redirect(url_for('student_dashboard'))

# --- PARENT & OTHER ROUTES ---
@app.route('/parent')
def parent_dashboard():
    if session.get('role') != 'parent': return redirect(url_for('home'))
    lang = request.args.get('lang', 'en')
    t = TRANSLATIONS.get(lang, TRANSLATIONS['en'])
    conn = get_db_connection()
    roll = session['student_roll']
    user = conn.execute("SELECT * FROM users WHERE roll_number = ?", (roll,)).fetchone()
    present_days = conn.execute("SELECT COUNT(DISTINCT date) FROM attendance WHERE roll_no = ?", (roll,)).fetchone()[0]
    attendance = min(int((present_days / 30) * 100), 100) if present_days else 0
    marks = conn.execute("SELECT * FROM marks WHERE roll_number = ?", (roll,)).fetchall()
    
    avg_score = int(sum([m['score'] for m in marks]) / len(marks)) if marks else 0
    total_due = 0 
    notices = conn.execute("SELECT * FROM notices ORDER BY id DESC LIMIT 5").fetchall()
    fee_history = conn.execute("SELECT * FROM fee_history WHERE roll_number = ? ORDER BY id DESC", (roll,)).fetchall()
    ai_status = "Good Standing" if attendance >= 75 else "At Risk"
    ai_color = "success" if attendance >= 75 else "danger"
    conn.close()
    return render_template('parent_dashboard.html', user=user, name=user['name'], roll=roll, marks=marks, attendance=attendance, avg_score=avg_score, fee=total_due, notices=notices, fee_history=fee_history, ai_status=ai_status, ai_color=ai_color, t=t, current_lang=lang)

@app.route('/submit_grievance', methods=['POST'])
def submit_grievance():
    if session.get('role') not in ['student', 'parent']: return redirect(url_for('home'))
    is_anon = 1 if request.form.get('is_anonymous') else 0
    roll = session['user_id'] if session['role'] == 'student' else session['student_roll']
    msg = request.form['message'] + " (By Parent)" if session['role'] == 'parent' else request.form['message']
    conn = get_db_connection()
    conn.execute("INSERT INTO grievances (roll_number, message, date_posted, is_anonymous) VALUES (?, ?, ?, ?)", 
                 (roll, msg, datetime.now().strftime("%Y-%m-%d"), is_anon))
    conn.commit()
    conn.close()
    flash("Grievance submitted.", "success")
    return redirect(url_for('student_dashboard'))

@app.route('/update_profile', methods=['POST'])
def update_profile():
    if session.get('role') != 'student': return redirect(url_for('home'))
    roll = session['user_id']
    conn = get_db_connection()
    
    if 'profile_pic' in request.files:
        f = request.files['profile_pic']
        if f.filename != '':
            timestamp = int(time.time())
            fname = secure_filename(f"{roll}_{timestamp}_{f.filename}")
            f.save(os.path.join(app.config['PROFILE_FOLDER'], fname))
            conn.execute("UPDATE users SET profile_pic=? WHERE roll_number=?", (fname, roll))
            
    branch = request.form.get('branch')
    year = request.form.get('year')
    conn.execute("UPDATE users SET email=?, phone=?, address=?, branch=?, year=? WHERE roll_number=?", 
                 (request.form['email'], request.form['phone'], request.form['address'], branch, year, roll))
    conn.commit()
    conn.close()
    flash('Profile updated!', 'success')
    return redirect(url_for('student_dashboard'))

# --- AI APPLY LEAVE ROUTE ---
@app.route('/apply_leave', methods=['POST'])
def apply_leave():
    if session.get('role') != 'student': return redirect(url_for('home'))
    
    reason = request.form['reason']
    from_date = request.form['from_date']
    to_date = request.form['to_date']
    
    doc_filename = None
    ai_status = "Pending"
    ai_msg = "No document provided. Manual verification required."
    
    if 'medical_doc' in request.files:
        f = request.files['medical_doc']
        if f and f.filename != '':
            doc_filename = secure_filename(f"leave_{session['user_id']}_{int(time.time())}_{f.filename}")
            filepath = os.path.join(app.config['DOC_FOLDER'], doc_filename)
            f.save(filepath)
            
            ai_status, ai_msg = analyze_medical_certificate(filepath)

    conn = get_db_connection()
    conn.execute("INSERT INTO leaves (roll_number, name, reason, from_date, to_date, status, document, ai_analysis) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", 
                 (session['user_id'], session['name'], reason, from_date, to_date, ai_status, doc_filename, ai_msg))
    conn.commit()
    conn.close()
    
    if ai_status == "Auto-Approved":
        flash("Leave Auto-Approved by AI Medical Verifier!", "success")
    else:
        flash("Leave applied. " + ai_msg, "info")
        
    return redirect(url_for('student_dashboard'))

@app.route('/study_buddy', methods=['GET', 'POST'])
def study_buddy():
    if session.get('role') != 'student': return redirect(url_for('home'))
    summary = None
    if request.method == 'POST':
        f = request.files['doc']
        if f:
            pdf_reader = PyPDF2.PdfReader(f)
            text = ""
            for page in pdf_reader.pages: text += page.extract_text()
            summary = generate_summary(text)
    return render_template('study_buddy.html', summary=summary)

# --- PAYMENT GATEWAY CHECKOUT SCREEN ---
@app.route('/checkout_fee', methods=['GET', 'POST'])
def checkout_fee():
    if session.get('role') not in ['student', 'parent']: 
        return redirect(url_for('home'))
        
    semester = request.form.get('semester') or request.args.get('semester', 'Sem 1')
    amount = request.form.get('amount') or request.args.get('amount', '30000')
    
    return render_template_string(PAYMENT_GATEWAY_HTML, semester=semester, amount=amount)

# --- ROUTE ALIAS ---
@app.route('/pay_fee', methods=['GET', 'POST'])
def pay_fee():
    return checkout_fee()

# --- PROCESS PAYMENT & AUTOMATICALLY EMAIL/SMS RECEIPT ---
@app.route('/process_payment', methods=['POST'])
def process_payment():
    if session.get('role') not in ['student', 'parent']: 
        return redirect(url_for('home'))
        
    roll = session['user_id'] if session['role'] == 'student' else session['student_roll']
    amount = int(request.form.get('amount', 0))
    sem = request.form.get('semester', 'Sem 1')
    payment_method = request.form.get('payment_method', 'Online')
    
    conn = get_db_connection()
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
        
        if session.get('role') == 'student': 
            add_xp(roll, 100) 

        user = conn.execute("SELECT name, email FROM users WHERE roll_number=?", (roll,)).fetchone()
        student_email = user['email'] if user else None
        student_name = user['name'] if user else "Student"
        
        # Dispatch Twilio WhatsApp/SMS notification to parent upon fee payment
        parent_rec = conn.execute("SELECT phone FROM parents WHERE student_roll=?", (roll,)).fetchone()
        if parent_rec and parent_rec['phone']:
            send_whatsapp_alert(parent_rec['phone'], student_name, 'fee_paid', str(amount))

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

        try:
            if student_email:
                msg = Message(
                    subject=f"Payment Confirmation - Fee Receipt ({tid})",
                    sender=app.config['MAIL_USERNAME'],
                    recipients=[student_email]
                )
                msg.body = (
                    f"Dear {student_name},\n\n"
                    f"Your fee payment of Rs. {amount}/- for {sem} has been successfully processed via {payment_method}.\n\n"
                    f"Transaction ID: {tid}\n"
                    f"Date: {date_now}\n\n"
                    f"Please find your official payment receipt attached to this email.\n\n"
                    f"Regards,\n"
                    f"Accounts Department\n"
                    f"New Science Degree College"
                )
                msg.attach(f"Receipt_{tid}.pdf", "application/pdf", pdf_bytes)
                mail.send(msg)
        except Exception as e:
            print(f"Mail delivery failed: {e}")

        conn.close()

        return render_template_string(
            PAYMENT_SUCCESS_HTML, 
            tid=tid, 
            roll=roll, 
            semester=sem, 
            amount=amount, 
            payment_method=payment_method, 
            date_now=date_now, 
            txn_db_id=txn_db_id
        )
        
    conn.close()
    flash("Error processing fee record.", "danger")
    return redirect(url_for('student_dashboard'))

# --- DOWNLOAD ID CARD ROUTE ---
@app.route('/download_id_card')
def download_id_card():
    roll = request.args.get('roll') or session.get('user_id') or session.get('student_roll')
    if not roll:
        conn = get_db_connection()
        st = conn.execute("SELECT roll_number FROM users WHERE role='student' LIMIT 1").fetchone()
        conn.close()
        roll = st['roll_number'] if st else '2602'
        
    conn = get_db_connection()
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

# --- BONAFIDE CERTIFICATE ROUTE ---
@app.route('/bonafide')
def bonafide():
    roll = request.args.get('roll') or session.get('user_id') or session.get('student_roll')
    if not roll:
        conn = get_db_connection()
        st = conn.execute("SELECT roll_number FROM users WHERE role='student' LIMIT 1").fetchone()
        conn.close()
        roll = st['roll_number'] if st else '2602'
    
    conn = get_db_connection()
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
    c.drawString(30, 30, f"Verify authenticity at: 127.0.0.1:5000/verify")

    c.showPage()
    c.save()
    buffer.seek(0)
    return send_file(buffer, as_attachment=True, download_name=f"Secure_Bonafide_{roll}.pdf", mimetype='application/pdf')

# --- CERTIFICATE VERIFICATION ROUTE ---
@app.route('/verify', methods=['GET', 'POST'])
def verify_certificate():
    if request.method == 'POST':
        cert_hash = request.form.get('cert_hash', '').strip()
        conn = get_db_connection()
        record = conn.execute('''
            SELECT l.*, u.name, u.branch FROM certificate_ledger l 
            JOIN users u ON l.roll_number = u.roll_number WHERE l.cert_hash = ?
        ''', (cert_hash,)).fetchone()
        conn.close()
        if record: return render_template('verify.html', status="VALID", record=record)
        else: return render_template('verify.html', status="INVALID")
    return render_template('verify.html', status=None)

# --- ADMIN WATERMARK TOOL ---
@app.route('/watermark', methods=['GET', 'POST'])
def watermark_tool():
    if session.get('role') != 'admin': 
        return redirect(url_for('home'))
        
    if request.method == 'POST':
        if 'encode' in request.form:
            f = request.files['image']
            text = request.form['secret_text']
            if f and text:
                img = Image.open(f).convert('RGB')
                encoded_img = encode_image(img, text)
                if encoded_img:
                    buffer = BytesIO()
                    encoded_img.save(buffer, format="PNG")
                    buffer.seek(0)
                    return send_file(buffer, mimetype='image/png', as_attachment=True, download_name="secure_stego_image.png")
                else:
                    flash("Text too long for this image!", "danger")
                    
    return render_template('watermark.html')

# --- ADMIN BROADCAST EMAIL ROUTE ---
@app.route('/broadcast_email', methods=['POST'])
def broadcast_email():
    if session.get('role') != 'admin': 
        return redirect(url_for('home'))
        
    subject = request.form.get('subject')
    message_body = request.form.get('message')
    
    conn = get_db_connection()
    students = conn.execute("SELECT email FROM users WHERE role='student' AND email IS NOT NULL AND email != ''").fetchall()
    conn.close()
    
    if not students:
        flash("⚠️ No students with email addresses found.", "warning")
        return redirect(url_for('admin_dashboard'))
    
    recipient_list = [s['email'] for s in students]
    
    try:
        msg = Message(subject=f"[NSDC Notice] {subject}", 
                      sender=app.config['MAIL_USERNAME'], 
                      recipients=[], 
                      bcc=recipient_list)
        msg.body = f"Dear Student,\n\n{message_body}\n\n--\nAdmin Office\nNew Science Degree College"
        mail.send(msg)
        
        flash(f"✅ Email broadcast sent to {len(recipient_list)} students!", "success")
    except Exception as e:
        print(f"Broadcast Error: {e}")
        flash("❌ Failed to send email. Check your internet or SMTP settings.", "danger")
        
    return redirect(url_for('admin_dashboard'))

# --- DOWNLOAD FEE RECEIPT ROUTE ---
@app.route('/download_receipt/<int:id>')
def download_receipt(id):
    conn = get_db_connection()
    txn = conn.execute("SELECT * FROM fee_history WHERE id=?", (id,)).fetchone()
    
    if not txn:
        conn.close()
        flash("Receipt record not found!", "danger")
        return redirect(url_for('home'))
        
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

# --- DIGITAL LOCKER: UPLOAD DOCUMENT ---
@app.route('/upload_document', methods=['POST'])
def upload_document():
    if session.get('role') != 'student': 
        return redirect(url_for('home'))
        
    roll = session['user_id']
    f = request.files.get('doc_file')
    doc_type = request.form.get('doc_type')
    
    if f and f.filename != '':
        fname = secure_filename(f"{roll}_{doc_type}_{f.filename}")
        f.save(os.path.join(app.config['DOC_FOLDER'], fname))
        
        conn = get_db_connection()
        conn.execute("INSERT INTO documents (roll_number, doc_type, filename, upload_date) VALUES (?, ?, ?, ?)", 
                    (roll, doc_type, fname, datetime.now().strftime("%Y-%m-%d")))
        conn.commit()
        conn.close()
        
        flash(f'✅ {doc_type} uploaded successfully for verification.', 'success')
    else:
        flash('❌ No file selected.', 'danger')
        
    return redirect(url_for('student_dashboard'))

# --- DIGITAL LOCKER: VIEW/OPEN UPLOADED DOCUMENTS ---
@app.route('/view_document/<filename>')
def view_document(filename):
    if 'user_id' not in session:
        return redirect(url_for('home'))
        
    return send_from_directory(app.config['DOC_FOLDER'], filename)

# --- REGISTER REST API BLUEPRINT ---
from flask_cors import CORS
from api_routes import api
app.register_blueprint(api)

# Allowed CORS origins for Vite React frontend and local dev
allowed_origins_env = os.environ.get('CORS_ORIGINS', 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000,http://127.0.0.1:5000,http://localhost:5000')
allowed_origins = [orig.strip() for orig in allowed_origins_env.split(',') if orig.strip()]
CORS(app, resources={r"/api/*": {"origins": allowed_origins}}, supports_credentials=True)

if __name__ == '__main__':
    app.run(debug=True, port=5000)