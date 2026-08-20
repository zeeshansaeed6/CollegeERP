import sqlite3

def add_fee_column():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()
    
    try:
        # Add the 'fee' column with a default value of 0
        cursor.execute("ALTER TABLE users ADD COLUMN fee INTEGER DEFAULT 0")
        print("Success: 'fee' column added to users table.")
    except sqlite3.OperationalError:
        print("Notice: 'fee' column already exists.")
        
    conn.commit()
    conn.close()

if __name__ == "__main__":
    add_fee_column()