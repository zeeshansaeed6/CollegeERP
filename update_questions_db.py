import sqlite3

def add_questions_table():
    conn = sqlite3.connect('attendance.db')
    cursor = conn.cursor()

    # Create table for Quiz Questions
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS quiz_questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT,
            option_a TEXT,
            option_b TEXT,
            option_c TEXT,
            correct_option TEXT
        )
    ''')
    
    # Add some default questions so it's not empty
    cursor.execute("SELECT count(*) FROM quiz_questions")
    if cursor.fetchone()[0] == 0:
        questions = [
            ("Which function outputs text?", "print()", "echo()", "write()", "a"),
            ("Is Python mutable?", "Yes", "No", "Maybe", "a"),
            ("Extension for Python file?", ".py", ".pt", ".txt", "a")
        ]
        cursor.executemany("INSERT INTO quiz_questions (question, option_a, option_b, option_c, correct_option) VALUES (?, ?, ?, ?, ?)", questions)
        print("Default questions added.")

    conn.commit()
    conn.close()
    print("Success: Quiz Questions table created.")

if __name__ == "__main__":
    add_questions_table()