import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { UserCheck, Wallet, Trophy, Globe, MessageSquare, Send } from 'lucide-react';

export default function ParentDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState('en');

  // Grievance Form State
  const [message, setMessage] = useState('');
  const [isAnon, setIsAnon] = useState(false);
  const [submittingGrievance, setSubmittingGrievance] = useState(false);

  useEffect(() => {
    fetchParentData(lang);
  }, [lang]);

  const fetchParentData = async (selectedLang) => {
    try {
      const res = await api.get(`/parent/dashboard?lang=${selectedLang}`);
      setData(res.data);
    } catch {
      toast.error('Failed to load child information');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitGrievance = async (e) => {
    e.preventDefault();
    if (!message) return;
    setSubmittingGrievance(true);
    try {
      await api.post('/student/grievance', {
        message,
        is_anonymous: isAnon
      });
      toast.success('Grievance / Feedback submitted directly to Principal office');
      setMessage('');
      setIsAnon(false);
    } catch {
      toast.error('Failed to submit grievance');
    } finally {
      setSubmittingGrievance(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const { user, attendance, total_due, avg_score, marks = [], notices = [], translations: t = {} } = data || {};

  return (
    <div className="animate-fade-in">
      {/* Multilingual Selector Header Card */}
      <div className="card mb-4" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', color: 'white', border: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8 }}>
              {t.title || 'Parent Portal'}
            </span>
            <h2 style={{ margin: '4px 0 6px 0', fontSize: '1.8rem' }}>
              {t.welcome || 'Welcome Parent of'} {user?.name}
            </h2>
            <p style={{ margin: 0, opacity: 0.85, fontSize: '0.9rem' }}>
              Roll Number: {user?.roll_number} | Course: {user?.branch || 'BCA'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.1)', padding: '6px 12px', borderRadius: 'var(--radius-md)' }}>
            <Globe size={18} />
            <select 
              value={lang} 
              onChange={(e) => setLang(e.target.value)}
              style={{ background: 'transparent', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer', outline: 'none', margin: 0, padding: 4 }}
            >
              <option value="en" style={{ color: 'black' }}>English</option>
              <option value="te" style={{ color: 'black' }}>తెలుగు (Telugu)</option>
              <option value="hi" style={{ color: 'black' }}>हिन्दी (Hindi)</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="stats-grid mb-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <UserCheck size={28} />
          </div>
          <div>
            <div className="stat-label">{t.att || 'Attendance Rate'}</div>
            <div className="stat-value">{attendance}<small>%</small></div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fff7ed', color: '#ea580c' }}>
            <Wallet size={28} />
          </div>
          <div>
            <div className="stat-label">{t.fee || 'Tuition Dues'}</div>
            <div className="stat-value" style={{ color: total_due > 0 ? '#ea580c' : 'var(--success)' }}>
              ₹{total_due.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
            <Trophy size={28} />
          </div>
          <div>
            <div className="stat-label">{t.marks || 'Avg Marks'}</div>
            <div className="stat-value">{avg_score}<small>%</small></div>
          </div>
        </div>
      </div>

      <div className="grid-2-1">
        {/* Child Semester Marks */}
        <div className="card">
          <div className="card-header">
            <h3>🎓 {t.marks || 'Marks'} Report</h3>
          </div>
          {marks.length > 0 ? (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Semester</th>
                    <th>Subject</th>
                    <th>Score</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {marks.map((m, idx) => (
                    <tr key={idx}>
                      <td><strong>{m.semester}</strong></td>
                      <td>{m.subject}</td>
                      <td><strong>{m.score}/100</strong></td>
                      <td>
                        <span className={`badge ${m.score >= 40 ? 'badge-success' : 'badge-danger'}`}>
                          {m.score >= 40 ? 'Passed' : 'Backlog'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No marks recorded yet.</p>
            </div>
          )}
        </div>

        {/* Feedback / Grievance Box */}
        <div className="card">
          <div className="card-header">
            <h3><MessageSquare size={18} className="text-primary" /> Direct Parent Feedback</h3>
          </div>
          <form onSubmit={handleSubmitGrievance}>
            <div className="form-group">
              <label>Message / Suggestion for Administration</label>
              <textarea 
                className="form-control" 
                rows={4} 
                placeholder="Share any feedback, transportation issues, or academic concerns..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required 
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <input 
                type="checkbox" 
                id="anon" 
                checked={isAnon} 
                onChange={(e) => setIsAnon(e.target.checked)} 
                style={{ width: 16, height: 16, margin: 0 }}
              />
              <label htmlFor="anon" style={{ fontSize: '0.85rem', margin: 0, cursor: 'pointer' }}>
                Keep submission anonymous
              </label>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submittingGrievance}>
              {submittingGrievance ? 'Sending...' : '📨 Submit to Principal Desk'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
