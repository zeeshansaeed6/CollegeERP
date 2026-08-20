import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { downloadPdf } from '../../api/client';
import toast from 'react-hot-toast';
import { 
  UserCheck, Wallet, Trophy, Flame, Bolt, Megaphone, 
  Send, Sparkles, AlertTriangle, CheckCircle, ArrowRight,
  Calculator, Download, Lock, CheckSquare, ShieldCheck
} from 'lucide-react';

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Safe-Bunk Calculator State
  const [targetAttendance, setTargetAttendance] = useState(75);

  // Hall ticket downloading state
  const [downloadingTicket, setDownloadingTicket] = useState(false);

  // Leave form state
  const [leaveReason, setLeaveReason] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [medicalDoc, setMedicalDoc] = useState(null);
  const [submittingLeave, setSubmittingLeave] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const res = await api.get('/student/dashboard');
      setData(res.data);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    if (!leaveReason || !fromDate || !toDate) {
      toast.error('Please fill all required fields');
      return;
    }
    setSubmittingLeave(true);
    try {
      const formData = new FormData();
      formData.append('reason', leaveReason);
      formData.append('from_date', fromDate);
      formData.append('to_date', toDate);
      if (medicalDoc) {
        formData.append('medical_doc', medicalDoc);
      }

      const res = await api.post('/student/leaves/apply', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      toast.success(res.data.message || 'Leave applied successfully');
      setLeaveReason('');
      setFromDate('');
      setToDate('');
      setMedicalDoc(null);
      fetchDashboardData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit leave');
    } finally {
      setSubmittingLeave(false);
    }
  };

  const handleDownloadHallTicket = async () => {
    setDownloadingTicket(true);
    try {
      await downloadPdf('/download/hall-ticket', `Hall_Ticket_${data?.user?.roll_number || 'Exam'}.pdf`);
      toast.success('Official Examination Hall Ticket downloaded!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to generate hall ticket');
    } finally {
      setDownloadingTicket(false);
    }
  };

  if (loading) {
    return (
      <div>
        <div className="stats-grid">
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
        <div className="grid-2-1" style={{ marginTop: 24 }}>
          <div className="skeleton" style={{ height: 280 }} />
          <div className="skeleton" style={{ height: 280 }} />
        </div>
      </div>
    );
  }

  if (!data) return <div>No data available</div>;

  const { user, attendance, total_due, avg_score, ai_status, ai_color, notices, leaderboard, xp_percentage, my_leaves } = data;

  // Safe-Bunk Calculator Math (Assumes ~30 semester working days benchmark)
  const totalClasses = 30;
  const attendedClasses = Math.round((attendance / 100) * totalClasses);
  const targetPercent = targetAttendance / 100;
  
  // If current attendance is >= target: how many can skip?
  // (attended) / (total + skip) >= target  =>  skip <= (attended - target*total) / target
  const maxCanSkip = attendedClasses >= targetPercent * totalClasses 
    ? Math.max(0, Math.floor((attendedClasses - targetPercent * totalClasses) / targetPercent))
    : 0;

  // If current attendance is < target: how many consecutive must attend?
  // (attended + need) / (total + need) >= target  =>  need >= (target*total - attended) / (1 - target)
  const mustAttendConsecutive = attendedClasses < targetPercent * totalClasses
    ? Math.max(1, Math.ceil((targetPercent * totalClasses - attendedClasses) / (1 - targetPercent)))
    : 0;

  const hallTicketUnlocked = attendance >= 75 && total_due === 0;

  return (
    <div className="animate-fade-in">
      {/* AI Health Advisory Banner */}
      <div 
        className="card card-glass mb-3" 
        style={{ 
          borderLeft: `6px solid var(--${ai_color})`, 
          display: 'flex', 
          alignItems: 'center', 
          gap: 20, 
          padding: '20px 24px' 
        }}
      >
        <div 
          style={{ 
            width: 48, 
            height: 48, 
            background: `var(--${ai_color})`, 
            color: 'white', 
            borderRadius: '50%', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            fontSize: '1.4rem',
            flexShrink: 0
          }}
        >
          {ai_status === 'Good Standing' ? <CheckCircle size={24} /> : <AlertTriangle size={24} />}
        </div>
        <div>
          <h4 style={{ margin: '0 0 4px 0', fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 10 }}>
            AI Advisory Status: 
            <span className={`badge badge-${ai_color}`}>{ai_status}</span>
          </h4>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            {ai_status === 'Good Standing' 
              ? 'Your attendance is above 75%! You are fully eligible for semester exams and placement drives.' 
              : 'Warning: Attendance is below 75%. You are at risk of exam detention and placement ineligibility.'}
          </p>
        </div>
      </div>

      {/* Stats Summary Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <UserCheck size={28} />
          </div>
          <div>
            <div className="stat-label">Attendance Rate</div>
            <div className="stat-value">
              {attendance}<small>%</small>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fff7ed', color: '#ea580c' }}>
            <Wallet size={28} />
          </div>
          <div>
            <div className="stat-label">Pending Tuition</div>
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
            <div className="stat-label">Academic Avg</div>
            <div className="stat-value">
              {avg_score}<small>%</small>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Attendance Safe-Bunk & Hall Ticket Row */}
      <div className="grid-1-1 mb-4">
        {/* Attendance Safe-Bunk Simulator Widget */}
        <div className="card">
          <div className="card-header">
            <h3><Calculator size={20} className="text-primary" /> Attendance Safe-Bunk Simulator</h3>
            <span className="badge badge-primary">{attendance}% Current</span>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.85rem', fontWeight: 600 }}>
              <span>Target Minimum Attendance:</span>
              <strong style={{ color: 'var(--primary)', fontSize: '1rem' }}>{targetAttendance}%</strong>
            </div>
            <input 
              type="range" 
              min="65" 
              max="90" 
              step="5"
              value={targetAttendance} 
              onChange={(e) => setTargetAttendance(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
              <span>65% (Border)</span>
              <span>75% (Mandatory)</span>
              <span>85% (Distinction)</span>
            </div>
          </div>

          {attendance >= targetAttendance ? (
            <div style={{ background: 'var(--success-bg)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--success-text)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>
                <CheckCircle size={18} /> Safe Bunk Margin: {maxCanSkip} Lectures
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--success-text)', lineHeight: 1.4 }}>
                You can safely miss up to <strong>{maxCanSkip} more lectures</strong> and your attendance will still remain at or above <strong>{targetAttendance}%</strong>!
              </p>
            </div>
          ) : (
            <div style={{ background: 'var(--warning-bg)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--warning-text)', fontWeight: 700, fontSize: '0.95rem', marginBottom: 4 }}>
                <AlertTriangle size={18} /> Recovery Needed: {mustAttendConsecutive} Lectures
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--warning-text)', lineHeight: 1.4 }}>
                To reach your target of <strong>{targetAttendance}%</strong>, you must attend <strong>{mustAttendConsecutive} consecutive upcoming classes</strong> without missing any.
              </p>
            </div>
          )}
        </div>

        {/* Digital Examination Hall Ticket Card */}
        <div className="card">
          <div className="card-header">
            <h3><ShieldCheck size={20} className="text-primary" /> Examination Hall Ticket 2026</h3>
            <span className={`badge ${hallTicketUnlocked ? 'badge-success' : 'badge-danger'}`}>
              {hallTicketUnlocked ? 'Unlocked' : 'Locked'}
            </span>
          </div>

          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 16 }}>
            Official digital admit card with QR verification seal for Semester End Examinations.
          </p>

          <div style={{ background: 'var(--bg-input)', padding: '14px', borderRadius: 'var(--radius-md)', marginBottom: 18, fontSize: '0.82rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              {attendance >= 75 ? <CheckCircle size={16} color="var(--success)" /> : <AlertTriangle size={16} color="var(--danger)" />}
              <span>Attendance Criterion: <strong>{attendance}% / 75% min</strong></span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {total_due === 0 ? <CheckCircle size={16} color="var(--success)" /> : <AlertTriangle size={16} color="var(--danger)" />}
              <span>Tuition Dues: <strong>{total_due === 0 ? 'Fully Paid (Rs. 0)' : `Rs. ${total_due.toLocaleString()} Due`}</strong></span>
            </div>
          </div>

          {hallTicketUnlocked ? (
            <button 
              className="btn btn-primary btn-block" 
              onClick={handleDownloadHallTicket}
              disabled={downloadingTicket}
            >
              <Download size={18} /> {downloadingTicket ? 'Generating PDF...' : 'Download Official Hall Ticket (PDF)'}
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 10 }}>
              <button 
                className="btn btn-outline btn-block" 
                onClick={() => navigate(total_due > 0 ? '/student/fees' : '/timetable')}
              >
                {total_due > 0 ? 'Pay Dues to Unlock' : 'View Timetable'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Grid: Left side gamification + notice, right side leaderboard + leave */}
      <div className="grid-2-1">
        <div>
          {/* XP & Level Card */}
          <div className="xp-card mb-3">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '2rem', fontWeight: 800 }}>Level {user?.level || 1}</h2>
                <p style={{ margin: 0, opacity: 0.9, fontWeight: 500 }}>Academic Scholar Rank</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.4rem', fontWeight: 800 }}>{user?.xp || 0} XP</div>
                <small style={{ opacity: 0.8 }}>Total Earned</small>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 600 }}>
              <span>Progress to Level {(user?.level || 1) + 1}</span>
              <span>{xp_percentage}%</span>
            </div>
            <div className="xp-bar-bg">
              <div className="xp-bar-fill" style={{ width: `${xp_percentage}%` }} />
            </div>

            <div style={{ marginTop: 22 }}>
              <button 
                className="btn" 
                style={{ background: 'white', color: 'var(--primary)', fontWeight: 700 }}
                onClick={() => navigate('/student/quiz')}
              >
                <Bolt size={18} color="#f59e0b" fill="#f59e0b" /> Take Quiz (+50 XP)
              </button>
            </div>
          </div>

          {/* Notice Board */}
          <div className="card">
            <div className="card-header">
              <h3><Megaphone size={20} className="text-primary" /> Official Notice Board</h3>
            </div>
            {notices && notices.length > 0 ? (
              notices.map((n) => (
                <div key={n.id} className="notice-item">
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <h4>{n.title}</h4>
                    <span className="notice-date">{n.date_posted}</span>
                  </div>
                  <p>{n.message}</p>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <p>No new notices posted yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div>
          {/* Leaderboard Card */}
          <div className="card mb-3">
            <div className="card-header">
              <h3>🏆 Class Leaderboard</h3>
            </div>
            {leaderboard && leaderboard.length > 0 ? (
              <table style={{ margin: 0 }}>
                <tbody>
                  {leaderboard.map((student, idx) => {
                    const rankClass = idx === 0 ? 'rank-1' : idx === 1 ? 'rank-2' : idx === 2 ? 'rank-3' : 'rank-other';
                    const isCurrentUser = student.name === user?.name;
                    return (
                      <tr key={idx}>
                        <td style={{ border: 'none', padding: '10px 0', background: 'transparent' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div className={`rank-circle ${rankClass}`}>{idx + 1}</div>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                              {student.name.split(' ')[0]}
                              {isCurrentUser && (
                                <span className="badge badge-primary" style={{ fontSize: '0.7rem', marginLeft: 6 }}>You</span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td style={{ border: 'none', padding: '10px 0', textAlign: 'right', background: 'transparent' }}>
                          <span style={{ fontWeight: 700, color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                            {student.xp} XP
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">No rankings available</div>
            )}
          </div>

          {/* Quick Apply Leave */}
          <div className="card">
            <div className="card-header">
              <h3><Send size={18} className="text-success" /> Apply Leave</h3>
            </div>
            <form onSubmit={handleApplyLeave}>
              <div className="form-group">
                <textarea 
                  className="form-control" 
                  rows={2} 
                  placeholder="Reason for leave..."
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  required 
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label style={{ fontSize: '0.75rem' }}>From Date</label>
                  <input 
                    type="date" 
                    className="form-control"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    required 
                  />
                </div>
                <div className="form-group">
                  <label style={{ fontSize: '0.75rem' }}>To Date</label>
                  <input 
                    type="date" 
                    className="form-control"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    required 
                  />
                </div>
              </div>

              {/* AI Medical OCR Box */}
              <div 
                style={{ 
                  marginBottom: 16, 
                  padding: 14, 
                  background: 'var(--success-bg)', 
                  borderRadius: 'var(--radius-md)', 
                  border: '1px dashed var(--success)' 
                }}
              >
                <label style={{ fontSize: '0.82rem', color: 'var(--success-text)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Sparkles size={16} /> AI Medical Auto-Approve (Optional)
                </label>
                <p style={{ fontSize: '0.75rem', color: 'var(--success-text)', margin: '0 0 8px 0', lineHeight: 1.3 }}>
                  Upload a doctor's prescription image. AI OCR will scan it and auto-approve verified sick leaves!
                </p>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="form-control"
                  style={{ background: 'white', marginBottom: 0, padding: 6, fontSize: '0.8rem' }}
                  onChange={(e) => setMedicalDoc(e.target.files[0])}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={submittingLeave}>
                {submittingLeave ? 'Analyzing & Submitting...' : 'Submit Leave Request'}
              </button>
            </form>

            {/* Leave History */}
            {my_leaves && my_leaves.length > 0 && (
              <div style={{ marginTop: 20, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Recent Requests
                </h4>
                <div style={{ maxHeight: 180, overflowY: 'auto' }}>
                  {my_leaves.slice(0, 3).map((l) => (
                    <div 
                      key={l.id} 
                      style={{ 
                        background: 'var(--bg-input)', 
                        padding: 10, 
                        borderRadius: 'var(--radius-sm)', 
                        marginBottom: 8, 
                        fontSize: '0.82rem' 
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong>{l.from_date} to {l.to_date}</strong>
                        <span className={`badge ${l.status === 'Auto-Approved' || l.status === 'Approved' ? 'badge-success' : l.status === 'Pending' ? 'badge-warning' : 'badge-danger'}`}>
                          {l.status}
                        </span>
                      </div>
                      <div style={{ color: 'var(--text-secondary)' }}>{l.reason}</div>
                      {l.ai_analysis && (
                        <div style={{ marginTop: 4, fontSize: '0.72rem', color: 'var(--primary)' }}>
                          🤖 {l.ai_analysis}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
