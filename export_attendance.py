import sqlite3
import pandas as pd

# Connect to database
conn = sqlite3.connect("attendance.db")

# Read attendance table
query = """
SELECT roll_no, date, time
FROM attendance
ORDER BY date, roll_no
"""

df = pd.read_sql_query(query, conn)

# Export to Excel
df.to_excel("attendance_report.xlsx", index=False)

conn.close()

print("✅ Attendance exported to attendance_report.xlsx")
