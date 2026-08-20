import sqlite3

def add_notes_table():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    # Create Notes Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT,
            filename TEXT,
            uploaded_date TEXT
        )
    ''')

    conn.commit()
    conn.close()
    print("Success: 'notes' table created.")

if __name__ == "__main__":
    add_notes_table()