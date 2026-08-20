import sqlite3

def fix_database():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()
    
    print("🔧 Attempting to fix database...")

    try:
        # 1. Drop the broken table
        cursor.execute("DROP TABLE IF EXISTS event_registrations")
        print("✅ Deleted old 'event_registrations' table.")
        
        # 2. Force creation of the correct table
        cursor.execute('''
            CREATE TABLE event_registrations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_id INTEGER,
                student_roll TEXT,
                registered_at TEXT
            )
        ''')
        print("✅ Created new 'event_registrations' table with 'student_roll' column.")
        
        conn.commit()
        print("🚀 Database fixed! You can run app.py now.")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    fix_database()