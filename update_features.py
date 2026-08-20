import sqlite3

def add_features_tables():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    # 1. Create Notices Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS notices (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            message TEXT,
            date_posted TEXT
        )
    ''')

    # 2. Create Leave Applications Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS leaves (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_number TEXT,
            name TEXT,
            reason TEXT,
            from_date TEXT,
            to_date TEXT,
            status TEXT DEFAULT 'Pending'
        )
    ''')

    conn.commit()
    conn.close()
    print("Success: Notices and Leaves tables added.")

if __name__ == "__main__":
    add_features_tables()