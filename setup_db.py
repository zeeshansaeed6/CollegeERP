import sqlite3

def init_db():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()
    
    # Create Users Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            roll_number TEXT PRIMARY KEY,
            name TEXT,
            password TEXT,
            role TEXT
        )
    ''')

    # Create Marks Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS marks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_number TEXT,
            semester TEXT,
            subject TEXT,
            score INTEGER
        )
    ''')

    # Create Default Admin (if not exists)
    try:
        cursor.execute("INSERT INTO users (roll_number, name, password, role) VALUES (?, ?, ?, ?)", 
                       ('admin', 'Administrator', 'admin123', 'admin'))
        print("Admin account created (User: admin, Pass: admin123)")
    except sqlite3.IntegrityError:
        print("Admin account already exists.")

    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()