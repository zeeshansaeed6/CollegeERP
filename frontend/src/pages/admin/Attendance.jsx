import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Camera, Calendar, CheckSquare, RefreshCw, Clock, UserCheck } from 'lucide-react';

export default function AdminAttendance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [savingManual, setSavingManual] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [training, setTraining] = useState(false);

  useEffect(() => {
    fetchAttendance();
  }, []);

  const fetchAttendance = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
      // Pre-select all students for manual mark
      setSelectedStudents((res.data.students || []).map(s => s.roll_number));
    } catch {
      toast.error('Failed to load attendance logs');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchFaceScanner = async () => {
    setScanning(true);
    toast.loading('Starting OpenCV Face ID camera scanner window on host machine...', { id: 'face-scan' });
    try {
      const res = await api.post('/admin/start-face-attendance');
      toast.success(res.data.message || 'Face ID session completed!', { id: 'face-scan' });
      fetchAttendance();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start camera scanner', { id: 'face-scan' });
    } finally {
      setScanning(false);
    }
  };

  const handleTrainModel = async () => {
    setTraining(true);
    toast.loading('Training LBPH neural face recognition model...', { id: 'train-model' });
    try {
      const res = await api.post('/admin/train-face-model');
      toast.success(res.data.message || 'Model trained successfully!', { id: 'train-model' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Training failed', { id: 'train-model' });
    } finally {
      setTraining(false);
    }
  };

  const handleToggleStudent = (roll) => {
    setSelectedStudents(prev => 
      prev.includes(roll) ? prev.filter(r => r !== roll) : [...prev, roll]
    );
  };

  const handleSaveManualAttendance = async (e) => {
    e.preventDefault();
    setSavingManual(true);
    try {
      await api.post('/admin/attendance/manual', {
        attendance_date: attendanceDate,
        present_students: selectedStudents
      });
      toast.success(`Date-wise attendance saved for ${attendanceDate}`);
      fetchAttendance();
    } catch (err) {
      toast.error('Failed to save attendance');
    } finally {
      setSavingManual(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 400 }} />;
  }

  const attendanceRecords = data?.attendance_records || [];
  const students = data?.students || [];

  return (
    <div className="animate-fade-in">
      {/* Face Recognition Action Card */}
      <div className="card mb-4" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', color: 'white', border: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8 }}>AI Vision System</span>
            <h3 style={{ margin: '4px 0 6px 0', fontSize: '1.4rem' }}>Live Webcam Face ID Attendance</h3>
            <p style={{ margin: 0, opacity: 0.85, fontSize: '0.88rem' }}>
              Launches OpenCV neural face recognizer. Automatically marks attendance and dispatches Twilio SMS notifications to parents.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button 
              type="button"
              onClick={handleTrainModel} 
              disabled={training || scanning}
              className="btn btn-outline" 
              style={{ color: 'white', borderColor: 'rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.1)', cursor: 'pointer' }}
            >
              <RefreshCw size={16} className={training ? 'spin' : ''} /> {training ? 'Training...' : 'Retrain Model'}
            </button>
            <button 
              type="button"
              onClick={handleLaunchFaceScanner} 
              disabled={scanning || training}
              className="btn btn-success" 
              style={{ fontWeight: 700, cursor: 'pointer' }}
            >
              <Camera size={18} /> {scanning ? 'Scanner Running...' : 'Launch Face ID Scanner'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid-2-1">
        {/* Attendance Records Log */}
        <div className="card">
          <div className="card-header">
            <h3><UserCheck size={18} className="text-primary" /> Live Attendance Activity Log</h3>
          </div>
          {attendanceRecords.length > 0 ? (
            <div className="table-container" style={{ maxHeight: 420, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Roll Number</th>
                    <th>Student Name</th>
                    <th>Date</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceRecords.map((r, idx) => (
                    <tr key={idx}>
                      <td><code>{r.roll_no}</code></td>
                      <td><strong>{r.name || 'Student'}</strong></td>
                      <td>{r.date}</td>
                      <td>
                        <span className="badge badge-success">
                          <Clock size={12} /> {r.time}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No attendance records logged for today.</p>
            </div>
          )}
        </div>

        {/* Date-Wise Manual Attendance Sheet */}
        <div className="card">
          <div className="card-header">
            <h3><Calendar size={18} className="text-warning" /> Date-Wise Register</h3>
          </div>
          <form onSubmit={handleSaveManualAttendance}>
            <div className="form-group">
              <label>Select Attendance Date</label>
              <input 
                type="date" 
                className="form-control" 
                value={attendanceDate}
                onChange={(e) => setAttendanceDate(e.target.value)}
                required
              />
            </div>

            <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 700 }}>Mark Present ({selectedStudents.length}/{students.length})</label>
              <button 
                type="button" 
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedStudents(selectedStudents.length === students.length ? [] : students.map(s => s.roll_number))}
              >
                Toggle All
              </button>
            </div>

            <div style={{ maxHeight: 250, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 12, marginBottom: 16 }}>
              {students.map((s) => (
                <div 
                  key={s.roll_number} 
                  style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}
                >
                  <input 
                    type="checkbox" 
                    id={`s-${s.roll_number}`}
                    checked={selectedStudents.includes(s.roll_number)}
                    onChange={() => handleToggleStudent(s.roll_number)}
                    style={{ width: 18, height: 18, cursor: 'pointer', margin: 0 }}
                  />
                  <label htmlFor={`s-${s.roll_number}`} style={{ cursor: 'pointer', fontSize: '0.88rem', margin: 0 }}>
                    <strong>{s.name}</strong> <span style={{ color: 'var(--text-muted)' }}>({s.roll_number})</span>
                  </label>
                </div>
              ))}
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={savingManual}>
              {savingManual ? 'Updating Records...' : 'Save Manual Attendance'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
