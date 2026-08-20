import sqlite3

def add_quiz_table():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    # Create the missing quiz_results table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS quiz_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_number TEXT,
            name TEXT,
            subject TEXT,
            score INTEGER,
            total INTEGER,
            date_taken TEXT
        )
    ''')

    conn.commit()
    conn.close()
    print("Success: 'quiz_results' table created successfully.")

if __name__ == "__main__":
    add_quiz_table()