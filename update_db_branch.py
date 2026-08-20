import sqlite3

def add_branch_year():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()
    
    try:
        cursor.execute("ALTER TABLE users ADD COLUMN branch TEXT")
        print("✅ Added 'branch' column.")
    except: pass

    try:
        cursor.execute("ALTER TABLE users ADD COLUMN year TEXT")
        print("✅ Added 'year' column.")
    except: pass

    conn.commit()
    conn.close()

if __name__ == "__main__":
    add_branch_year()