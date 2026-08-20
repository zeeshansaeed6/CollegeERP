import sqlite3

# Connect to your attendance database
conn = sqlite3.connect('attendance.db')
cursor = conn.cursor()

# Update the parent phone number for a specific student roll number
target_roll = '1'  # Replace with your actual student roll number
new_phone = '+916264377593'  # Replace with your real WhatsApp phone numberssssssssssssssssss

cursor.execute("UPDATE parents SET phone = ? WHERE student_roll = ?", (new_phone, target_roll))
conn.commit()
conn.close()

print("✅ Parent phone number updated successfully in attendance.db!")