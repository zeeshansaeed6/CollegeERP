import sqlite3

def fix_events_table():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()
    
    print("🔧 Fixing Events Table...")

    try:
        # 1. Delete the incomplete table
        cursor.execute("DROP TABLE IF EXISTS events")
        print("✅ Deleted old 'events' table.")
        
        # 2. Recreate it with the correct columns
        cursor.execute('''
            CREATE TABLE events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT,
                description TEXT,
                date TEXT,
                time TEXT,
                venue TEXT,
                total_seats INTEGER,
                available_seats INTEGER
            )
        ''')
        print("✅ Created new 'events' table with 'available_seats'.")
        
        conn.commit()
        print("🚀 Database fixed! Restart app.py now.")
        
    except Exception as e:
        print(f"❌ Error: {e}")
    finally:
        conn.close()

if __name__ == "__main__":
    fix_events_table()