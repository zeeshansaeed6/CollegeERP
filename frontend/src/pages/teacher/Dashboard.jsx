import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { BookOpen, HelpCircle, FileText, Users, Award, Plus, Upload, CheckSquare } from 'lucide-react';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTeacherData();
  }, []);

  const fetchTeacherData = async () => {
    try {
      const res = await api.get('/teacher/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load faculty dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const { students = [], my_notes = [], my_questions = [], subject = 'General' } = data || {};

  return (
    <div className="animate-fade-in">
      {/* Department Summary Header Card */}
      <div className="card mb-4" style={{ background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)', color: 'white', border: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8 }}>Faculty Portal</span>
            <h2 style={{ margin: '4px 0 6px 0', fontSize: '1.8rem' }}>Department: {subject}</h2>
            <p style={{ margin: 0, opacity: 0.85, fontSize: '0.9rem' }}>
              Manage curriculum notes, exam generator banks, and assign student term marks.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn" style={{ background: 'white', color: 'var(--primary)', fontWeight: 700 }} onClick={() => navigate('/teacher/notes')}>
              <Upload size={16} /> Upload Notes
            </button>
            <button className="btn btn-outline" style={{ color: 'white', borderColor: 'rgba(255,255,255,0.4)', background: 'rgba(255,255,255,0.1)' }} onClick={() => navigate('/teacher/exam')}>
              <FileText size={16} /> Generate Exam PDF
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="stats-grid mb-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#eff6ff', color: '#3b82f6' }}>
            <Users size={28} />
          </div>
          <div>
            <div className="stat-label">Enrolled Students</div>
            <div className="stat-value">{students.length}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fdf4ff', color: '#a855f7' }}>
            <BookOpen size={28} />
          </div>
          <div>
            <div className="stat-label">Uploaded Notes</div>
            <div className="stat-value">{my_notes.length}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#10b981' }}>
            <HelpCircle size={28} />
          </div>
          <div>
            <div className="stat-label">Question Bank</div>
            <div className="stat-value">{my_questions.length}</div>
          </div>
        </div>
      </div>

      <div className="grid-1-1">
        {/* My Notes */}
        <div className="card">
          <div className="card-header">
            <h3><BookOpen size={18} className="text-primary" /> My Uploaded Study Notes</h3>
          </div>
          {my_notes.length > 0 ? (
            <div className="table-container" style={{ maxHeight: 280, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Uploaded Date</th>
                  </tr>
                </thead>
                <tbody>
                  {my_notes.map((n) => (
                    <tr key={n.id}>
                      <td><strong>{n.title}</strong></td>
                      <td className="text-muted">{n.uploaded_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>You have not uploaded any study notes yet.</p>
            </div>
          )}
        </div>

        {/* My Quiz Questions */}
        <div className="card">
          <div className="card-header">
            <h3><HelpCircle size={18} className="text-warning" /> Subject Quiz Pool</h3>
          </div>
          {my_questions.length > 0 ? (
            <div style={{ maxHeight: 280, overflowY: 'auto' }}>
              {my_questions.map((q) => (
                <div key={q.id} style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 'var(--radius-sm)', marginBottom: 8, fontSize: '0.85rem' }}>
                  <strong>{q.question}</strong>
                  <div style={{ color: 'var(--success)', marginTop: 4, fontSize: '0.78rem' }}>
                    Correct Option: ({q.correct_option?.toUpperCase()})
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No questions added to the pool yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
