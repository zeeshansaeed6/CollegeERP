import sqlite3

def upgrade_for_teachers():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()
    
    try:
        # Add 'subject' to users (for Teachers)
        cursor.execute("ALTER TABLE users ADD COLUMN subject TEXT")
        print("✅ Added 'subject' column to users.")
    except: pass

    try:
        # Add 'subject' and 'author' to quizzes (For Teacher's Exams)
        cursor.execute("ALTER TABLE quiz_questions ADD COLUMN subject TEXT")
        cursor.execute("ALTER TABLE quiz_questions ADD COLUMN author TEXT")
        print("✅ Added columns to quiz_questions.")
    except: pass

    try:
        # Add 'subject' and 'author' to notes
        cursor.execute("ALTER TABLE notes ADD COLUMN subject TEXT")
        cursor.execute("ALTER TABLE notes ADD COLUMN author TEXT")
        print("✅ Added columns to notes.")
    except: pass

    conn.commit()
    conn.close()

if __name__ == "__main__":
    upgrade_for_teachers()