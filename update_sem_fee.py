import sqlite3

def setup_semester_fees():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    # 1. Create the new table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS semester_fees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            roll_number TEXT,
            semester TEXT,       -- e.g., "Sem 1"
            total_fee INTEGER,   -- e.g., 25000
            paid_fee INTEGER     -- e.g., 10000
        )
    ''')

    # 2. Populate default data for existing students
    # We will assign ₹25,000 fee for Sem 1 to Sem 6 for every student
    students = cursor.execute("SELECT roll_number FROM users").fetchall()
    
    for student in students:
        roll = student[0]
        # Check if they already have data to avoid duplicates
        existing = cursor.execute("SELECT * FROM semester_fees WHERE roll_number = ?", (roll,)).fetchone()
        
        if not existing:
            print(f"Generating fee structure for {roll}...")
            # Insert 6 rows (Sem 1 to Sem 6)
            for i in range(1, 7):
                cursor.execute("INSERT INTO semester_fees (roll_number, semester, total_fee, paid_fee) VALUES (?, ?, ?, ?)",
                               (roll, f"Sem {i}", 25000, 0))

    conn.commit()
    conn.close()
    print("Success: Semester-wise fee structure created!")

if __name__ == "__main__":
    setup_semester_fees()