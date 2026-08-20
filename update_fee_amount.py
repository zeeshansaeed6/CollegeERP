import sqlite3

def update_fees():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    try:
        # Update total_fee for ALL semesters to 60,000
        cursor.execute("UPDATE semester_fees SET total_fee = 30000")
        conn.commit()
        print("Success: All semester fees updated to ₹30,000.")
        
    except sqlite3.OperationalError:
        print("Error: Table 'semester_fees' does not exist. Please run the setup script first.")
    
    conn.close()

if __name__ == "__main__":
    update_fees()