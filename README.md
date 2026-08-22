# 🎓 CollegeERP — Next-Gen Campus Management & ERP System

<div align="center">

[![React](https://img.shields.io/badge/React-19.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Flask](https://img.shields.io/badge/Flask-3.0.x-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![OpenCV](https://img.shields.io/badge/OpenCV-LBPH_Face_AI-5C3EE8?style=for-the-badge&logo=opencv&logoColor=white)](https://opencv.org/)
[![SQLite](https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](LICENSE)

<p align="center">
  <strong>An enterprise-grade, full-stack ERP solution built for modern colleges and universities.</strong><br>
  Features 4 dedicated role-based portals, Biometric Face Recognition, AI Proctoring, OCR Verification, Gamification, QR/Blockchain-style Certificates, and Real-time Communication.
</p>

[Key Features](#-key-features) •
[Architecture](#-system-architecture) •
[Tech Stack](#-technology-stack) •
[Installation](#-installation--getting-started) •
[User Roles](#-user-roles--demo-credentials) •
[API Reference](#-api-endpoints-overview) •
[Contributing](#-contributing)

<br><br>

<img src="./assets/showcase_banner.jpg" alt="CollegeERP Showcase" width="100%" />

</div>

---

## 📌 Overview

**CollegeERP** is a full-stack Enterprise Resource Planning application designed for modern academic institutions. It replaces disjointed spreadsheets and legacy management software with a unified, high-performance platform.

Built with a modular **Flask REST API** backend and a **React 19 + Vite** frontend, the system provides high responsiveness, glassmorphic UI, JWT security, and advanced AI utilities for attendance, exam proctoring, certificate issuance, and fee tracking.

---

## ✨ Key Features

### 🛡️ 1. Multi-Role Dedicated Dashboards
* **🎓 Student Portal**: Track real-time attendance percentage, marks breakdown, fee payments with instant PDF receipts, interactive quizzes, redeemable **XP Store**, event registrations, placement drive applications, and verifiable bonafide/ID certificates.
* **👩‍🏫 Teacher Portal**: Upload subject-wise study notes, create custom timed quizzes, input semester/internal exam marks, generate formatted examination question papers as PDFs, and track student submissions.
* **👑 Administrator Portal**: Centralized campus command center for managing student/faculty rosters, automated fee records, leave applications, campus circulars/notices, placement drives, event capacity management, and biometric logs.
* **👨‍👩‍👧 Parent Portal**: Dedicated multilingual portal (**English, Hindi, Telugu**) for parents to monitor attendance alerts, academic grades, fee pending statuses, and raise grievances directly to college administration.

---

### 🤖 2. Artificial Intelligence & Computer Vision
* **Biometric Face Recognition Attendance**:
  * Utilizes **OpenCV & LBPH (Local Binary Patterns Histograms)** face recognizer.
  * Fast webcam dataset capture (50 samples per face) and instant model training for automated, touchless attendance marking.
* **AI Quiz Proctoring & Anti-Cheat**:
  * Real-time webcam monitoring during exams to detect suspicious head movements, face absences, and tab-switching events.
* **Medical Certificate OCR Verification**:
  * Integrated **Tesseract OCR (`pytesseract`)** for automated text extraction and validation of doctor-issued medical certificates submitted with leave applications.
* **Steganography & Watermarking**:
  * Invisible watermarking on sensitive institutional documents and images to prevent unauthorized leaks.
* **AI Study Buddy**:
  * Built-in text summarization engine to help students condense heavy lecture notes into quick revision points.

---

### 💳 3. Smart Fee Management & Notifications
* **Multi-Semester Breakdown**: Clear visibility into tuition, lab, library, and examination fees.
* **Simulated Payment Gateway**: Supports UPI (GPay/PhonePe/Paytm QR), Credit/Debit Cards, and Net Banking.
* **Automated PDF Invoices**: Generates tamper-resistant PDF fee receipts on the fly using **ReportLab**.
* **SMS & Email Broadcasts**: Integrated with **Twilio API** (SMS alerts) and **Flask-Mail / SMTP** for transaction alerts, fee reminders, and attendance warnings.

---

### 🎮 4. Gamified Campus Experience (XP Store)
* Students earn **XP points** for maintaining high attendance, participating in quizzes, and excelling in academics.
* In-app **XP Store** allowing students to redeem points for canteen vouchers, library privileges, priority workshop passes, and college merchandise.

---

### 📜 5. QR-Coded & Cryptographically Verifiable Certificates
* Generates institutional **Student ID Cards** and **Bonafide Certificates** containing secure dynamic QR codes.
* SHA-256 cryptographic ledger hashing enables instant public verification via `/verify/<certificate_hash>`.

---

### 📅 6. Timetable & In-App Messaging
* **Interactive Weekly Timetables**: Filter schedules by department, year, and weekday.
* **Student-Faculty Messaging**: In-app query resolution channel connecting students directly with their professors.

---

## 🏛️ System Architecture

```mermaid
graph TD
    Client[📱 React 19 Frontend<br>Vite + Lucide + ChartJS] -->|JWT Authenticated JSON API| Gateway[🚀 Flask 3.0 REST API Gateway]
    
    Gateway --> Auth[🔐 Auth & Security Service<br>JWT • Werkzeug Hash • Math CAPTCHA]
    Gateway --> StudentSvc[🎓 Student & Academic Module]
    Gateway --> FacultySvc[👩‍🏫 Faculty & Quiz Engine]
    Gateway --> AdminSvc[🛡️ Admin Management & Reports]
    Gateway --> ParentSvc[👨‍👩‍👧 Parent Multilingual Portal]
    
    Gateway --> CVModule[👁️ Computer Vision & AI<br>OpenCV LBPH Face Recog • Tesseract OCR]
    Gateway --> DocModule[📄 Document & PDF Engine<br>ReportLab • QRCode • PyPDF2]
    Gateway --> NotifModule[🔔 Notification Service<br>Twilio SMS • Flask-Mail SMTP]
    
    Gateway --> DB[(🗄️ SQLite Database<br>attendance.db)]
```

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend UI** | React 19, Vite, React Router DOM v7, Framer Motion, Lucide React, Chart.js, React-Chartjs-2, React Hot Toast |
| **Styling** | Modern CSS3 (Custom Glassmorphism, CSS Variables, Dark Theme, Responsive Flex/Grid) |
| **Backend API** | Python 3.11+, Flask 3.0, Flask-CORS, PyJWT, Werkzeug Security |
| **Database** | SQLite3 (`attendance.db`) with relational schema |
| **Computer Vision / AI** | OpenCV (`opencv-python-headless`), LBPH Face Recognizer, NumPy, Pillow, Tesseract OCR (`pytesseract`) |
| **PDF & QR Generation** | ReportLab, PyPDF2, QRCode |
| **Third-Party Integrations** | Twilio SMS API, Flask-Mail (Gmail SMTP) |
| **Production Deployment** | Gunicorn, Procfile, Render configuration |

---

## 📁 Repository Structure

```text
CollegeERP/
├── api_routes.py          # RESTful JSON API endpoints for React frontend (JWT Auth)
├── app.py                 # Core Flask server, routing, DB initialization & legacy SSR
├── attendance.db          # SQLite Database
├── dataset/               # Face recognition student image datasets
├── trainer/               # Trained OpenCV LBPH models (trainer.yml)
├── static/                # Static assets, CSS, images, and uploaded documents
├── templates/             # HTML templates & certificate print layouts
├── requirements.txt       # Python dependencies
├── Procfile               # Production WSGI process configuration
├── render.yaml            # Render Cloud deployment blueprint
├── .env.example           # Environment variable template
│
└── frontend/              # Modern React 19 Frontend
    ├── package.json       # Frontend scripts and dependencies
    ├── vite.config.js     # Vite bundler configuration
    ├── index.html         # Application HTML entry point
    └── src/
        ├── api/           # Axios client & centralized API service methods
        ├── assets/        # Frontend logos, graphics & vectors
        ├── components/    # Reusable UI widgets (Navbar, Sidebar, ProtectedRoute, etc.)
        ├── context/       # AuthContext (JWT management & session state)
        ├── layouts/       # DashboardLayout with dynamic sidebar & breadcrumbs
        ├── index.css      # Core design system & theme variables
        └── pages/
            ├── Login.jsx              # Universal role login with Math CAPTCHA
            ├── ForgotPassword.jsx     # OTP password recovery
            ├── VerifyCertificate.jsx  # QR Certificate validation portal
            ├── Timetable.jsx          # Academic schedule planner
            ├── Messages.jsx           # Real-time messaging center
            ├── student/               # Dashboard, Academics, Fees, Quiz, XPStore, Profile, Events
            ├── teacher/               # Dashboard, Notes, Quiz, Marks, ExamGenerator
            ├── admin/                 # Dashboard, Students, Teachers, Attendance, Fees, Leaves, etc.
            └── parent/                # Multilingual parent dashboard
```

---

## 🚀 Installation & Getting Started

### 📋 Prerequisites
Make sure you have the following installed:
* **Python 3.10+** ([Download](https://www.python.org/downloads/))
* **Node.js 18+ & npm** ([Download](https://nodejs.org/))
* **Git** ([Download](https://git-scm.com/))
* *(Optional)* **Tesseract-OCR** (for OCR medical certificate scanning)

---

### 1️⃣ Clone the Repository
```bash
git clone https://github.com/zeeshansaeed6/CollegeERP.git
cd CollegeERP
```

---

### 2️⃣ Backend Setup (Flask API)

1. Create and activate a Python virtual environment:
   ```bash
   # Windows (PowerShell)
   python -m venv venv
   .\venv\Scripts\Activate.ps1

   # Linux / macOS
   python3 -m venv venv
   source venv/bin/activate
   ```

2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

3. Configure Environment Variables:
   Create a `.env` file in the root directory (refer to `.env.example`):
   ```env
   # Flask & JWT Configuration
   SECRET_KEY=your_super_secret_flask_key_here
   JWT_SECRET=your_jwt_signing_secret_here

   # Email Configuration (Flask-Mail / Gmail SMTP)
   MAIL_SERVER=smtp.gmail.com
   MAIL_PORT=465
   MAIL_USER=your_college_email@gmail.com
   MAIL_PASS=your_gmail_app_password

   # Twilio Configuration (SMS & WhatsApp alerts)
   TWILIO_ACCOUNT_SID=your_twilio_account_sid
   TWILIO_AUTH_TOKEN=your_twilio_auth_token
   TWILIO_SMS_FROM=+1234567890
   ```

4. Initialize the Database & Run Backend:
   ```bash
   python app.py
   ```
   *Backend server will start at `http://127.0.0.1:5000`*

---

### 3️⃣ Frontend Setup (React + Vite)

1. Navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```

2. Install Node dependencies:
   ```bash
   npm install
   ```

3. Start the Vite Development Server:
   ```bash
   npm run dev
   ```
   *Frontend application will be accessible at `http://localhost:5173`*

---

## 👥 User Roles & Demo Credentials

| Role | Default Identifier | Password | Primary Capabilities |
|---|---|---|---|
| 👑 **Admin** | `admin` | `admin123` | Full ERP control, student/faculty master records, fees & leaves approval |
| 👩‍🏫 **Teacher** | `T101` *(or faculty roll)* | `teacher123` | Notes sharing, quiz creation, marks entry, exam paper generator |
| 🎓 **Student** | `22CS01` *(or student roll)*| `student123` | Attendance tracking, fees payment, quiz arena, XP store, certificates |
| 👨‍👩‍👧 **Parent** | Student Roll No (`22CS01`) | `parent123` | Attendance oversight, fee balance, gradebook, multilingual UI |

> 💡 *Note: Passwords can be customized via the respective dashboard profiles or migrated using `migrate_passwords.py`.*

---

## 🔌 API Endpoints Overview

| Method | Endpoint | Description | Role Required |
|---|---|---|---|
| `GET` | `/api/captcha` | Generates a dynamic math CAPTCHA token | Public |
| `POST` | `/api/login` | Authenticates user & returns JWT token | Public |
| `POST` | `/api/forgot-password` | Initiates OTP password recovery | Public |
| `GET` | `/api/verify/<hash>` | Validates digital certificate authenticity | Public |
| `GET` | `/api/student/dashboard` | Fetches student profile, metrics & attendance | Student |
| `GET` | `/api/student/academics` | Retrieves semester-wise marks & grades | Student |
| `POST` | `/api/student/pay-fee` | Submits fee transaction and produces receipt | Student |
| `GET` | `/api/student/store` | XP Store items catalog and redemption | Student |
| `GET` | `/api/teacher/dashboard`| Teacher subjects and active schedule | Teacher |
| `POST` | `/api/teacher/quiz` | Publishes a new subject quiz | Teacher |
| `POST` | `/api/teacher/generate-exam` | Generates a pro-formatted exam PDF | Teacher |
| `GET` | `/api/admin/stats` | High-level campus metrics & financials | Admin |
| `POST` | `/api/admin/student` | Registers a new student record | Admin |
| `GET` | `/api/parent/data` | Retrieves linked child's performance | Parent |

---

## 🚢 Deployment Guide

### Deploying on Render / Heroku / VPS
1. **Procfile** is pre-configured for Gunicorn:
   ```text
   web: gunicorn app:app
   ```
2. Build the React frontend bundle:
   ```bash
   cd frontend
   npm run build
   ```
3. Set your production environment variables in your cloud dashboard (Render/Railway/Heroku).

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the project repository
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'feat: Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  Developed with ❤️ by <a href="https://github.com/zeeshansaeed6"><strong>Zeeshan Saeed</strong></a>
</div>
