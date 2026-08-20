import sqlite3

# Connect to your database
conn = sqlite3.connect('attendance.db')
conn.row_factory = sqlite3.Row

# Fetch all parent accounts
parents = conn.execute("SELECT parent_id, student_roll, password FROM parents").fetchall()

print("--- VALID PARENT LOGINS ---")
for p in parents:
    print(f"Parent User ID: {p['parent_id']} | Password: {p['password']} | (Child Roll: {p['student_roll']})")
    
if not parents:
    print("No parent accounts exist in the database at all!")

conn.close()