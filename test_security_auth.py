import sys
import json
import sqlite3
import jwt
from datetime import datetime, timedelta

# Ensure UTF-8 output
if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

from app import app
from werkzeug.security import check_password_hash

client = app.test_client()

def test_security_auth():
    print("=== Testing Security & Authentication Hardening ===")
    
    # 1. Test Captcha Generation
    print("\n[1] Testing Captcha Generation Endpoint...")
    res = client.get('/api/auth/captcha')
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    captcha_data = res.get_json()
    assert 'question' in captcha_data, "Missing question in captcha response"
    assert 'captcha_token' in captcha_data, "Missing captcha_token in captcha response"
    print(f"  -> Generated Question: {captcha_data['question']}")
    print(f"  -> Generated Token: {captcha_data['captcha_token'][:25]}...")

    # Decode token to get real answer
    from api_routes import JWT_SECRET
    payload = jwt.decode(captcha_data['captcha_token'], JWT_SECRET, algorithms=['HS256'])
    real_answer = payload['ans']
    print(f"  -> Verified Token Payload Answer: {real_answer}")

    # 2. Test Login with Wrong Captcha
    print("\n[2] Testing Login with Wrong Captcha Answer...")
    res = client.post('/api/auth/login', json={
        'user_id': 'admin',
        'password': 'any',
        'captcha_answer': '99999',
        'captcha_token': captcha_data['captcha_token']
    })
    assert res.status_code == 400, f"Expected 400 for wrong captcha, got {res.status_code}"
    print(f"  -> Correctly Rejected with status {res.status_code}: {res.get_json()}")

    # 3. Test Login with Forged/Missing Captcha Token
    print("\n[3] Testing Login with Forged/Missing Captcha Token...")
    res = client.post('/api/auth/login', json={
        'user_id': 'admin',
        'password': 'any',
        'captcha_answer': '10',
        'captcha_token': 'forged_fake_token'
    })
    assert res.status_code == 400, f"Expected 400 for forged token, got {res.status_code}"
    print(f"  -> Correctly Rejected with status {res.status_code}: {res.get_json()}")

    # 4. Test Valid Admin Password Verification
    print("\n[4] Testing User Authentication & Password Hashing...")
    # Fetch admin user from DB
    conn = sqlite3.connect('attendance.db')
    conn.row_factory = sqlite3.Row
    admin = conn.execute("SELECT * FROM users WHERE roll_number='admin'").fetchone()
    conn.close()
    
    assert admin is not None, "Admin user not found in DB"
    assert str(admin['password']).startswith(('pbkdf2:', 'scrypt:', 'argon2:')), "Admin password is not hashed!"
    print(f"  -> Admin password in DB is securely hashed: {admin['password'][:30]}...")

    # Test login with invalid password
    res = client.post('/api/auth/login', json={
        'user_id': 'admin',
        'password': 'definitely_wrong_password_123',
        'captcha_answer': real_answer,
        'captcha_token': captcha_data['captcha_token']
    })
    assert res.status_code == 401, f"Expected 401 for wrong password, got {res.status_code}"
    print(f"  -> Wrong password correctly rejected with 401: {res.get_json()}")

    # 5. Check all users and parents in DB to confirm hashing
    print("\n[5] Auditing all Database Users and Parents for Plaintext Passwords...")
    conn = sqlite3.connect('attendance.db')
    conn.row_factory = sqlite3.Row
    users = conn.execute("SELECT roll_number, password FROM users").fetchall()
    parents = conn.execute("SELECT parent_id, password FROM parents").fetchall()
    conn.close()

    plaintext_users = [u['roll_number'] for u in users if u['password'] and not str(u['password']).startswith(('pbkdf2:', 'scrypt:', 'argon2:'))]
    plaintext_parents = [p['parent_id'] for p in parents if p['password'] and not str(p['password']).startswith(('pbkdf2:', 'scrypt:', 'argon2:'))]

    print(f"  -> Total Users Checked: {len(users)} (Plaintext: {len(plaintext_users)})")
    print(f"  -> Total Parents Checked: {len(parents)} (Plaintext: {len(plaintext_parents)})")
    assert len(plaintext_users) == 0, f"Found unhashed users: {plaintext_users}"
    assert len(plaintext_parents) == 0, f"Found unhashed parents: {plaintext_parents}"

    print("\n[SUCCESS] All security & authentication tests PASSED flawlessly!")

if __name__ == '__main__':
    test_security_auth()
