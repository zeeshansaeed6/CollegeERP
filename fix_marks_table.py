import sqlite3

def fix_db():
    print("Connecting to database...")
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    # Create Marks Table
    print("Creating 'marks' table...")
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS marks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_number TEXT,
            semester TEXT,
            subject TEXT,
            score INTEGER
        )
    ''')

    # Create Users Table (Just in case it's missing too)
    print("Ensuring 'users' table exists...")
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            roll_number TEXT PRIMARY KEY,
            name TEXT,
            password TEXT,
            role TEXT
        )
    ''')
    
    # Add Admin user if not exists
    try:
        cursor.execute("INSERT INTO users (roll_number, name, password, role) VALUES (?, ?, ?, ?)", 
                       ('admin', 'Administrator', 'admin123', 'admin'))
        print("Admin user created/verified.")
    except sqlite3.IntegrityError:
        print("Admin user already exists.")

    conn.commit()
    conn.close()
    print("SUCCESS: Database fixed! You can now run app.py.")

if __name__ == "__main__":
    fix_db()