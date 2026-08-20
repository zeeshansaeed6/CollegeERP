import sqlite3

# Replace '101' with your actual test student's roll number!
student_roll = '19' 
real_number = '+916392949321'

conn = sqlite3.connect('attendance.db')
cursor = conn.cursor()

# This specifically targets the PARENTS table
cursor.execute("UPDATE parents SET phone = ? WHERE student_roll = ?", (real_number, student_roll))
conn.commit()
conn.close()

print(f"✅ Parent phone for Roll {student_roll} successfully updated to {real_number}!")