import sqlite3

def add_fee_history_table():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    # Create Fee History Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS fee_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_number TEXT,
            amount INTEGER,
            transaction_id TEXT,
            date_paid TEXT,
            status TEXT
        )
    ''')

    conn.commit()
    conn.close()
    print("Success: Fee History table created.")

if __name__ == "__main__":
    add_fee_history_table()