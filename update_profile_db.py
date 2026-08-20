import sqlite3

def add_profile_columns():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    try:
        # Add new columns for profile data
        cursor.execute("ALTER TABLE users ADD COLUMN email TEXT")
        cursor.execute("ALTER TABLE users ADD COLUMN phone TEXT")
        cursor.execute("ALTER TABLE users ADD COLUMN address TEXT")
        cursor.execute("ALTER TABLE users ADD COLUMN profile_pic TEXT DEFAULT 'default.png'")
        
        print("✅ Success: Profile columns added to 'users' table.")
    except sqlite3.OperationalError:
        print("ℹ️ Info: Columns likely already exist.")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    add_profile_columns()