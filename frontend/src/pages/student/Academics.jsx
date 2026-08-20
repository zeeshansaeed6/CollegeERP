import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { BookOpen, FileText, Download, Sparkles, Award, Calculator, TrendingUp, CheckCircle } from 'lucide-react';

function getGradePoint(score) {
  if (score >= 90) return { grade: 'O', point: 10, label: 'Outstanding' };
  if (score >= 80) return { grade: 'A+', point: 9, label: 'Excellent' };
  if (score >= 70) return { grade: 'A', point: 8, label: 'Very Good' };
  if (score >= 60) return { grade: 'B+', point: 7, label: 'Good' };
  if (score >= 50) return { grade: 'B', point: 6, label: 'Above Average' };
  if (score >= 40) return { grade: 'C', point: 5, label: 'Pass' };
  return { grade: 'F', point: 0, label: 'Fail / Backlog' };
}

export default function Academics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [studyDoc, setStudyDoc] = useState(null);
  const [summary, setSummary] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  // Target SGPA simulator
  const [targetSGPA, setTargetSGPA] = useState(8.5);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await api.get('/student/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load academic records');
    } finally {
      setLoading(false);
    }
  };

  const handleStudyBuddy = async (e) => {
    e.preventDefault();
    if (!studyDoc) {
      toast.error('Please upload a PDF document first');
      return;
    }
    setSummarizing(true);
    setSummary('');
    try {
      const formData = new FormData();
      formData.append('doc', studyDoc);
      const res = await api.post('/student/study-buddy', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setSummary(res.data.summary);
      toast.success('Study summary generated!');
    } catch {
      toast.error('Failed to analyze document');
    } finally {
      setSummarizing(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const marks = data?.marks || [];
  const notes = data?.notes || [];

  // Calculate Cumulative CGPA
  const totalPoints = marks.reduce((acc, m) => acc + getGradePoint(m.score).point, 0);
  const currentCGPA = marks.length > 0 ? (totalPoints / marks.length).toFixed(2) : '0.00';

  // Estimate required average percentage for Target SGPA
  // e.g., 10.0 -> 90%, 9.0 -> 80%, 8.0 -> 70%
  const estimatedRequiredScore = Math.min(100, Math.max(40, Math.round(targetSGPA * 9.5)));

  return (
    <div className="animate-fade-in">
      {/* Top CGPA & Performance Overview */}
      <div className="stats-grid mb-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
            <Award size={28} />
          </div>
          <div>
            <div className="stat-label">Cumulative GPA (CGPA)</div>
            <div className="stat-value" style={{ color: Number(currentCGPA) >= 7 ? 'var(--primary)' : 'var(--warning)' }}>
              {currentCGPA}<small>/ 10.0</small>
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#059669' }}>
            <TrendingUp size={28} />
          </div>
          <div>
            <div className="stat-label">Academic Status</div>
            <div className="stat-value" style={{ fontSize: '1.4rem', color: 'var(--success)' }}>
              {Number(currentCGPA) >= 8.5 ? 'First Class Distinction' : Number(currentCGPA) >= 6.5 ? 'First Class' : 'Second Class'}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fdf4ff', color: '#c084fc' }}>
            <BookOpen size={28} />
          </div>
          <div>
            <div className="stat-label">Courses Evaluated</div>
            <div className="stat-value">{marks.length} Subjects</div>
          </div>
        </div>
      </div>

      {/* Grid: Marks Table & CGPA Simulator */}
      <div className="grid-2-1 mb-4">
        {/* Semester Marks Table */}
        <div className="card">
          <div className="card-header">
            <h3><Award size={20} className="text-primary" /> 10-Point UGC Marks Breakdown</h3>
          </div>
          {marks.length > 0 ? (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Semester</th>
                    <th>Subject Title</th>
                    <th>Raw Score</th>
                    <th>Grade & Points</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {marks.map((m, idx) => {
                    const gp = getGradePoint(m.score);
                    return (
                      <tr key={idx}>
                        <td><strong>{m.semester}</strong></td>
                        <td>{m.subject}</td>
                        <td>
                          <span style={{ fontWeight: 800, fontSize: '1.05rem', color: m.score >= 40 ? 'var(--text-primary)' : 'var(--danger)' }}>
                            {m.score}/100
                          </span>
                        </td>
                        <td>
                          <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                            {gp.grade} ({gp.point}.0)
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${m.score >= 40 ? 'badge-success' : 'badge-danger'}`}>
                            {m.score >= 40 ? 'Passed' : 'Backlog'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No semester marks recorded yet.</p>
            </div>
          )}
        </div>

        {/* Interactive SGPA Target Simulator */}
        <div className="card">
          <div className="card-header">
            <h3><Calculator size={20} className="text-primary" /> Target SGPA Estimator</h3>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
            Simulate your target semester GPA to see the required average score per subject.
          </p>

          <div style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.85rem', fontWeight: 600 }}>
              <span>Target Semester SGPA:</span>
              <strong style={{ color: 'var(--primary)', fontSize: '1.1rem' }}>{targetSGPA.toFixed(1)} / 10.0</strong>
            </div>
            <input 
              type="range" 
              min="5.0" 
              max="10.0" 
              step="0.1"
              value={targetSGPA} 
              onChange={(e) => setTargetSGPA(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
              <span>5.0 (Pass)</span>
              <span>7.5 (First Class)</span>
              <span>10.0 (Gold Medal)</span>
            </div>
          </div>

          <div style={{ background: 'var(--bg-input)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 4 }}>Target Benchmark Requirement:</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--primary)', marginBottom: 6 }}>
              ~{estimatedRequiredScore}% Average per Subject
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              To graduate with an SGPA of <strong>{targetSGPA.toFixed(1)}</strong>, target a minimum score of <strong>{estimatedRequiredScore}/100</strong> across upcoming semester exams.
            </p>
          </div>
        </div>
      </div>

      {/* Grid: AI Study Buddy & Study Materials */}
      <div className="grid-2-1 mb-4">
        {/* Available Study Notes */}
        <div className="card">
          <div className="card-header">
            <h3><BookOpen size={20} className="text-primary" /> Faculty Uploaded Study Materials</h3>
          </div>
          {notes.length > 0 ? (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Topic / Note Title</th>
                    <th>Subject</th>
                    <th>Faculty Author</th>
                    <th>Date Uploaded</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {notes.map((n) => (
                    <tr key={n.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <FileText size={18} color="var(--primary)" />
                          <strong>{n.title}</strong>
                        </div>
                      </td>
                      <td><span className="badge badge-primary">{n.subject || 'General'}</span></td>
                      <td>{n.author || 'Faculty'}</td>
                      <td className="text-muted" style={{ fontSize: '0.85rem' }}>{n.uploaded_date}</td>
                      <td>
                        <a 
                          href={`/static/notes/${n.filename}`} 
                          download 
                          className="btn btn-outline btn-sm"
                          target="_blank" 
                          rel="noreferrer"
                        >
                          <Download size={14} /> Download
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No study materials uploaded yet.</p>
            </div>
          )}
        </div>

        {/* AI Study Buddy Summarizer */}
        <div className="card card-glass">
          <div className="card-header">
            <h3><Sparkles size={20} color="#f59e0b" /> AI Study Buddy</h3>
          </div>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
            Upload lecture notes or textbooks (PDF). Our NLP engine extracts key takeaways for exam revision!
          </p>

          <form onSubmit={handleStudyBuddy}>
            <div className="form-group">
              <input 
                type="file" 
                accept=".pdf"
                className="form-control"
                onChange={(e) => setStudyDoc(e.target.files[0])}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={summarizing}>
              {summarizing ? '🧠 Analyzing & Summarizing...' : '✨ Generate AI Study Notes'}
            </button>
          </form>

          {summary && (
            <div style={{ marginTop: 18, padding: 14, background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <h4 style={{ fontSize: '0.88rem', marginBottom: 6, color: 'var(--primary)' }}>📌 Core Revision Summary:</h4>
              <p style={{ fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--text-primary)' }}>{summary}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
