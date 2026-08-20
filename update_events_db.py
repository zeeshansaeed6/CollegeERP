import sqlite3

def add_event_tables():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()
    
    # 1. Create Events Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS events (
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
    
    # 2. Create Registrations Table (To track who registered)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS event_registrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_id INTEGER,
            student_roll TEXT,
            registered_at TEXT
        )
    ''')
    
    print("✅ Database Updated: 'events' and 'event_registrations' tables added.")
    conn.commit()
    conn.close()

if __name__ == "__main__":
    add_event_tables()