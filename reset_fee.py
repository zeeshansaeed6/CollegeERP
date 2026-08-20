import sqlite3

def reset_all_fees():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    try:
        # 1. Reset Paid Amount to 0 for everyone
        cursor.execute("UPDATE semester_fees SET paid_fee = 0")
        print("✅ Success: All semester paid amounts set to 0.")

        # 2. Clear the Transaction History Log
        cursor.execute("DELETE FROM fee_history")
        print("✅ Success: Payment history cleared.")

        conn.commit()
        
    except sqlite3.OperationalError as e:
        print(f"❌ Error: {e}")
    
    conn.close()

if __name__ == "__main__":
    reset_all_fees()