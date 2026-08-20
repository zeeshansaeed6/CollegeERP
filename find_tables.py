import sqlite3

def check_structure():
    print("--- CONNECTING TO DATABASE ---")
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    # List all tables
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tables = cursor.fetchall()
    
    if not tables:
        print("ERROR: The database is empty! No tables found.")
        print("Make sure 'attendance.db' is in the SAME folder as this script.")
    else:
        print("Found these tables:")
        for t in tables:
            print(f" - {t[0]}")

    conn.close()

if __name__ == "__main__":
    check_structure()