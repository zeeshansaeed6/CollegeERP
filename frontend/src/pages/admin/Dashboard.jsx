import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { 
  Users, GraduationCap, Clock, CheckSquare, 
  Calendar, Briefcase, FileCheck, ArrowUpRight 
} from 'lucide-react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title } from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, Title);

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load admin analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 400 }} />;
  }

  const {
    students = [],
    teachers = [],
    leaves = [],
    stats_fees = [0, 0],
    stats_attendance = [0, 0],
    stats_marks = [0, 0],
    total_students = 0,
    pending_docs = [],
    events = [],
    jobs = []
  } = data || {};

  // Chart data configurations
  const feeChartData = {
    labels: ['Paid Collections', 'Pending Dues'],
    datasets: [{
      data: stats_fees,
      backgroundColor: ['#10b981', '#ef4444'],
      borderWidth: 0
    }]
  };

  const attendanceChartData = {
    labels: ['Present Today', 'Absent Today'],
    datasets: [{
      data: stats_attendance,
      backgroundColor: ['#4f46e5', '#94a3b8'],
      borderWidth: 0
    }]
  };

  const marksChartData = {
    labels: ['Passed (>=40)', 'Failed (<40)'],
    datasets: [{
      data: stats_marks,
      backgroundColor: ['#06b6d4', '#f59e0b'],
      borderWidth: 0
    }]
  };

  return (
    <div className="animate-fade-in">
      {/* Top 4 KPI Metrics */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#eff6ff', color: '#3b82f6' }}>
            <GraduationCap size={28} />
          </div>
          <div>
            <div className="stat-label">Total Enrolled</div>
            <div className="stat-value">{total_students}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fdf4ff', color: '#c084fc' }}>
            <Users size={28} />
          </div>
          <div>
            <div className="stat-label">Faculty Staff</div>
            <div className="stat-value">{teachers.length}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fffbeb', color: '#f59e0b' }}>
            <Clock size={28} />
          </div>
          <div>
            <div className="stat-label">Pending Leaves</div>
            <div className="stat-value">{leaves.filter(l => l.status === 'Pending').length}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#10b981' }}>
            <FileCheck size={28} />
          </div>
          <div>
            <div className="stat-label">Pending Docs</div>
            <div className="stat-value">{pending_docs.length}</div>
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid-3 mb-4">
        <div className="card text-center">
          <h4 style={{ fontSize: '1rem', marginBottom: 16 }}>📊 Fee Collection Ratio</h4>
          <div style={{ maxHeight: 200, display: 'flex', justifyContent: 'center' }}>
            <Doughnut data={feeChartData} options={{ maintainAspectRatio: false }} />
          </div>
        </div>

        <div className="card text-center">
          <h4 style={{ fontSize: '1rem', marginBottom: 16 }}>📈 Today's Student Attendance</h4>
          <div style={{ maxHeight: 200, display: 'flex', justifyContent: 'center' }}>
            <Doughnut data={attendanceChartData} options={{ maintainAspectRatio: false }} />
          </div>
        </div>

        <div className="card text-center">
          <h4 style={{ fontSize: '1rem', marginBottom: 16 }}>🎯 Academic Exam Outcomes</h4>
          <div style={{ maxHeight: 200, display: 'flex', justifyContent: 'center' }}>
            <Doughnut data={marksChartData} options={{ maintainAspectRatio: false }} />
          </div>
        </div>
      </div>

      {/* Quick Overview Tables */}
      <div className="grid-2-1">
        {/* Recent Student Registrations */}
        <div className="card">
          <div className="card-header">
            <h3>🎓 Recently Enrolled Students</h3>
          </div>
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Roll No</th>
                  <th>Student Name</th>
                  <th>Branch / Year</th>
                  <th>Tuition Fee</th>
                </tr>
              </thead>
              <tbody>
                {students.slice(0, 5).map((s) => (
                  <tr key={s.roll_number}>
                    <td><code>{s.roll_number}</code></td>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.branch || 'BCA'} - {s.year || '1st Year'}</td>
                    <td>₹{s.current_fee?.toLocaleString() || '30,000'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pending Student Leaves */}
        <div className="card">
          <div className="card-header">
            <h3>📝 Pending Leaves</h3>
          </div>
          {leaves.filter(l => l.status === 'Pending').length > 0 ? (
            <div style={{ maxHeight: 240, overflowY: 'auto' }}>
              {leaves.filter(l => l.status === 'Pending').slice(0, 4).map((l) => (
                <div key={l.id} style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 'var(--radius-sm)', marginBottom: 8, fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <strong>{l.name}</strong>
                    <span className="badge badge-warning">Pending</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>{l.reason}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    {l.from_date} to {l.to_date}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: 20 }}>
              <p>No pending leave applications.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
