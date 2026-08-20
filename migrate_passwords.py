import sqlite3
import os
import sys
from werkzeug.security import generate_password_hash

# Ensure UTF-8 output on Windows
if sys.stdout.encoding != 'utf-8':
    sys.stdout.reconfigure(encoding='utf-8')

DATABASE = 'attendance.db'

def is_hashed(password_str):
    if not password_str:
        return False
    return password_str.startswith(('pbkdf2:', 'scrypt:', 'argon2:'))

def migrate_passwords():
    if not os.path.exists(DATABASE):
        print(f"Database {DATABASE} does not exist.")
        return

    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    users_migrated = 0
    parents_migrated = 0

    # 1. Migrate users table
    try:
        users = cursor.execute("SELECT roll_number, password FROM users").fetchall()
        for u in users:
            roll = u['roll_number']
            pwd = u['password']
            if pwd and not is_hashed(pwd):
                hashed = generate_password_hash(pwd)
                cursor.execute("UPDATE users SET password = ? WHERE roll_number = ?", (hashed, roll))
                users_migrated += 1
    except Exception as e:
        print(f"Error checking users table: {e}")

    # 2. Migrate parents table
    try:
        parents = cursor.execute("SELECT parent_id, password FROM parents").fetchall()
        for p in parents:
            pid = p['parent_id']
            pwd = p['password']
            if pwd and not is_hashed(pwd):
                hashed = generate_password_hash(pwd)
                cursor.execute("UPDATE parents SET password = ? WHERE parent_id = ?", (hashed, pid))
                parents_migrated += 1
    except Exception as e:
        print(f"Error checking parents table: {e}")

    conn.commit()
    conn.close()

    print(f"[SUCCESS] Password Migration Complete!")
    print(f"   - Users updated: {users_migrated}")
    print(f"   - Parents updated: {parents_migrated}")

if __name__ == '__main__':
    migrate_passwords()
