import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { 
  Bolt, ShieldAlert, CheckCircle, Video, Award, 
  ArrowLeft, ArrowRight, Clock, Flag, Trophy, Sparkles, 
  RotateCcw, Check, X, HelpCircle, Flame, Medal 
} from 'lucide-react';

export default function Quiz() {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  // Active Tab: 'arena' | 'leaderboard'
  const [viewTab, setViewTab] = useState('arena');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  // Timer State (5 minutes = 300 seconds)
  const [timeLeft, setTimeLeft] = useState(300);
  const timerRef = useRef(null);

  // Proctoring
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    fetchSubjects();
    return () => {
      stopCamera();
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  // Timer effect
  useEffect(() => {
    if (selectedSubject && questions.length > 0 && !result) {
      setTimeLeft(questions.length * 60); // 1 minute per question
      if (timerRef.current) clearInterval(timerRef.current);
      
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            toast.error('⏰ Time is up! Submitting your answers automatically.');
            handleSubmitQuizAuto();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [selectedSubject, questions, result]);

  const fetchSubjects = async () => {
    try {
      const res = await api.get('/student/quiz/subjects');
      setSubjects(res.data.subjects || []);
    } catch {
      toast.error('Failed to load quiz subjects');
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaderboard = async () => {
    setLoadingLeaderboard(true);
    try {
      const res = await api.get('/student/quiz/leaderboard');
      setLeaderboard(res.data.leaderboard || []);
    } catch {
      toast.error('Failed to load leaderboard');
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  const startQuiz = async (subject) => {
    setLoading(true);
    try {
      const res = await api.get(`/student/quiz/start/${encodeURIComponent(subject)}`);
      setQuestions(res.data.questions);
      setSelectedSubject(subject);
      setAnswers({});
      setFlagged({});
      setCurrentIdx(0);
      setResult(null);
      startCamera();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start quiz');
    } finally {
      setLoading(false);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (e) {
      console.warn('Camera not available for proctoring:', e);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
  };

  const handleSelectOption = (questionId, optionKey) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionKey }));
  };

  const toggleFlag = (questionId) => {
    setFlagged(prev => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const handleSubmitQuizAuto = async () => {
    stopCamera();
    if (timerRef.current) clearInterval(timerRef.current);
    setSubmitting(true);
    try {
      const res = await api.post('/student/quiz/submit', {
        subject: selectedSubject,
        answers: answers
      });
      setResult(res.data);
    } catch {
      toast.error('Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitQuiz = async () => {
    const answeredCount = Object.keys(answers).length;
    if (answeredCount < questions.length) {
      if (!window.confirm(`You have answered ${answeredCount} of ${questions.length} questions. Submit now?`)) {
        return;
      }
    }

    setSubmitting(true);
    stopCamera();
    if (timerRef.current) clearInterval(timerRef.current);
    try {
      const res = await api.post('/student/quiz/submit', {
        subject: selectedSubject,
        answers: answers
      });
      setResult(res.data);
      toast.success(`🎉 Quiz completed! You scored ${res.data.score}/${res.data.total}`);
    } catch {
      toast.error('Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  // 1. RESULT & DETAILED BREAKDOWN VIEW
  if (result) {
    const accuracy = result.accuracy_pct || Math.round((result.score / result.total) * 100);
    return (
      <div className="animate-fade-in" style={{ maxWidth: 840, margin: '20px auto' }}>
        {/* Score Card Summary */}
        <div className="card text-center mb-4" style={{ padding: '36px 24px' }}>
          <div style={{
            width: 76, height: 76,
            background: accuracy >= 70 ? 'var(--success-bg)' : 'rgba(239, 68, 68, 0.1)',
            color: accuracy >= 70 ? 'var(--success)' : 'var(--danger)',
            borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 16px auto'
          }}>
            <Award size={40} />
          </div>

          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, margin: 0 }}>
            {accuracy >= 80 ? '🌟 Outstanding Performance!' : accuracy >= 50 ? '👏 Good Job!' : '📚 Keep Practicing!'}
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
            Subject: <strong>{selectedSubject}</strong> • Accuracy: <strong>{accuracy}%</strong>
          </p>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: 14,
            maxWidth: 600,
            margin: '24px auto'
          }}>
            <div style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Score</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--primary)' }}>
                {result.score} <small style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>/ {result.total}</small>
              </div>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>XP Reward</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                <Flame size={22} /> +{result.xp_earned}
              </div>
            </div>

            <div style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Accuracy</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: accuracy >= 70 ? 'var(--success)' : 'var(--warning)' }}>
                {accuracy}%
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => { setSelectedSubject(null); setResult(null); }}>
              <RotateCcw size={16} /> Take Another Challenge
            </button>
            <button className="btn btn-outline" onClick={() => { setSelectedSubject(null); setResult(null); setViewTab('leaderboard'); fetchLeaderboard(); }}>
              <Trophy size={16} /> View Leaderboard
            </button>
          </div>
        </div>

        {/* Detailed Question-by-Question Review */}
        <div className="card">
          <div className="card-header">
            <h3><HelpCircle size={20} className="text-primary" /> Answer Key & Detailed Review</h3>
            <span className="badge badge-primary">{result.breakdown?.length || 0} Questions</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {result.breakdown?.map((item, idx) => (
              <div 
                key={idx}
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--bg-input)',
                  border: `1px solid ${item.is_correct ? 'rgba(16, 185, 129, 0.4)' : 'rgba(239, 68, 68, 0.4)'}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <span style={{ 
                      width: 24, height: 24, borderRadius: '50%', 
                      background: item.is_correct ? 'var(--success)' : 'var(--danger)', 
                      color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', 
                      fontSize: '0.75rem', fontWeight: 800, flexShrink: 0 
                    }}>
                      {idx + 1}
                    </span>
                    <strong style={{ fontSize: '0.95rem' }}>{item.question}</strong>
                  </div>
                  <span className={`badge ${item.is_correct ? 'badge-success' : 'badge-danger'}`}>
                    {item.is_correct ? '✓ Correct (+10 XP)' : '✗ Incorrect (0 XP)'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8, marginLeft: 34 }}>
                  {['a', 'b', 'c'].map((opt) => {
                    const optText = item.options[opt];
                    if (!optText) return null;
                    const isCorrect = item.correct_option?.toLowerCase() === opt;
                    const isUserChoice = item.selected_option?.toLowerCase() === opt;

                    let bg = 'var(--bg-card)';
                    let border = '1px solid var(--border)';
                    let color = 'var(--text-primary)';

                    if (isCorrect) {
                      bg = 'rgba(16, 185, 129, 0.15)';
                      border = '1px solid var(--success)';
                      color = 'var(--success-text)';
                    } else if (isUserChoice && !isCorrect) {
                      bg = 'rgba(239, 68, 68, 0.15)';
                      border = '1px solid var(--danger)';
                      color = 'var(--danger)';
                    }

                    return (
                      <div 
                        key={opt}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-sm)',
                          background: bg,
                          border: border,
                          color: color,
                          fontSize: '0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between'
                        }}
                      >
                        <span><strong>({opt.toUpperCase()})</strong> {optText}</span>
                        {isCorrect && <Check size={14} color="var(--success)" />}
                        {isUserChoice && !isCorrect && <X size={14} color="var(--danger)" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 2. ACTIVE QUIZ TAKING INTERFACE
  if (selectedSubject && questions.length > 0) {
    const currentQ = questions[currentIdx] || questions[0];
    const totalQ = questions.length;
    const answeredCount = Object.keys(answers).length;
    const progressPct = Math.round(((currentIdx + 1) / totalQ) * 100);

    return (
      <div className="animate-fade-in">
        {/* Top Header Bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: 'var(--bg-card)',
          padding: '12px 18px',
          borderRadius: 'var(--radius-md)',
          border: '1px solid var(--border)',
          marginBottom: 18,
          flexWrap: 'wrap',
          gap: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="btn btn-outline btn-sm" onClick={() => { stopCamera(); setSelectedSubject(null); }}>
              <ArrowLeft size={16} /> Exit
            </button>
            <span className="badge badge-primary">{selectedSubject}</span>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Question <strong>{currentIdx + 1}</strong> of <strong>{totalQ}</strong>
            </span>
          </div>

          {/* Timer Pill */}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '6px 14px', borderRadius: 20,
            background: timeLeft < 60 ? 'rgba(239, 68, 68, 0.15)' : 'var(--bg-input)',
            border: `1px solid ${timeLeft < 60 ? 'var(--danger)' : 'var(--border)'}`,
            color: timeLeft < 60 ? 'var(--danger)' : 'var(--text-primary)',
            fontWeight: 800, fontSize: '0.95rem'
          }}>
            <Clock size={16} color={timeLeft < 60 ? 'var(--danger)' : 'var(--primary)'} />
            <span>{formatTimer(timeLeft)}</span>
          </div>
        </div>

        <div className="grid-2-1">
          {/* Main Question Card */}
          <div>
            <div className="card mb-3" style={{ minHeight: 320 }}>
              {/* Progress bar */}
              <div style={{ height: 4, width: '100%', background: 'var(--bg-input)', borderRadius: 2, marginBottom: 18, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${progressPct}%`, background: 'var(--primary)', transition: 'width 0.3s' }} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <span className="badge badge-primary" style={{ fontSize: '0.8rem' }}>Question {currentIdx + 1}</span>
                <button 
                  type="button" 
                  className={`btn btn-sm ${flagged[currentQ.id] ? 'btn-warning' : 'btn-outline'}`}
                  onClick={() => toggleFlag(currentQ.id)}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', fontSize: '0.75rem' }}
                >
                  <Flag size={14} /> {flagged[currentQ.id] ? 'Flagged' : 'Flag for Review'}
                </button>
              </div>

              <h3 style={{ fontSize: '1.15rem', lineHeight: 1.5, marginBottom: 24, fontWeight: 700 }}>
                {currentQ.question}
              </h3>

              {/* Options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {['a', 'b', 'c'].map((opt) => {
                  const optText = currentQ[`option_${opt}`];
                  if (!optText) return null;
                  const isSelected = answers[currentQ.id] === opt;

                  return (
                    <button
                      key={opt}
                      type="button"
                      className={`btn ${isSelected ? 'btn-primary' : 'btn-outline'}`}
                      style={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        padding: '14px 18px',
                        fontSize: '0.95rem',
                        transition: 'all 0.2s ease',
                        border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border)'
                      }}
                      onClick={() => handleSelectOption(currentQ.id, opt)}
                    >
                      <span style={{
                        width: 24, height: 24, borderRadius: '50%',
                        background: isSelected ? 'white' : 'var(--bg-input)',
                        color: isSelected ? 'var(--primary)' : 'var(--text-secondary)',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.8rem', fontWeight: 800, marginRight: 12
                      }}>
                        {opt.toUpperCase()}
                      </span>
                      <span>{optText}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Nav Buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
              <button 
                className="btn btn-outline" 
                onClick={() => setCurrentIdx(prev => Math.max(0, prev - 1))}
                disabled={currentIdx === 0}
              >
                <ArrowLeft size={16} /> Previous
              </button>

              {currentIdx < totalQ - 1 ? (
                <button 
                  className="btn btn-primary" 
                  onClick={() => setCurrentIdx(prev => Math.min(totalQ - 1, prev + 1))}
                >
                  Next <ArrowRight size={16} />
                </button>
              ) : (
                <button 
                  className="btn btn-success" 
                  onClick={handleSubmitQuiz}
                  disabled={submitting}
                >
                  {submitting ? 'Submitting...' : '🚀 Finish & Submit Quiz'}
                </button>
              )}
            </div>
          </div>

          {/* Right Column: Palette & Proctor */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {/* Question Navigator Palette */}
            <div className="card">
              <div className="card-header">
                <h3><HelpCircle size={18} className="text-primary" /> Question Palette</h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {answeredCount}/{totalQ} Answered
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8, marginBottom: 14 }}>
                {questions.map((q, idx) => {
                  const isAns = !!answers[q.id];
                  const isFlag = !!flagged[q.id];
                  const isCur = currentIdx === idx;

                  let bg = 'var(--bg-input)';
                  let color = 'var(--text-primary)';
                  let border = '1px solid var(--border)';

                  if (isCur) {
                    border = '2px solid var(--primary)';
                  }
                  if (isAns) {
                    bg = 'var(--success)';
                    color = 'white';
                  }
                  if (isFlag) {
                    bg = '#f59e0b';
                    color = 'white';
                  }

                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIdx(idx)}
                      style={{
                        height: 36,
                        borderRadius: 'var(--radius-sm)',
                        background: bg,
                        color: color,
                        border: border,
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              {/* Legend */}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--success)' }} /> Answered
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: '#f59e0b' }} /> Flagged
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, background: 'var(--bg-input)', border: '1px solid var(--border)' }} /> Unanswered
                </span>
              </div>
            </div>

            {/* AI Live Proctoring */}
            <div className="card">
              <div className="card-header">
                <h3><Video size={18} color="var(--danger)" /> AI Anti-Cheat Proctor</h3>
              </div>
              <div style={{ background: '#000', borderRadius: 'var(--radius-md)', overflow: 'hidden', height: 160, position: 'relative' }}>
                <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <div style={{ position: 'absolute', bottom: 6, left: 6, background: 'rgba(0,0,0,0.7)', color: 'white', padding: '2px 6px', borderRadius: 4, fontSize: '0.68rem' }}>
                  🔴 Proctoring Active
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. MAIN ARENA & LEADERBOARD HOME
  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Online Quiz & Knowledge Arena</h2>
          <p>Compete in subject challenges, earn XP multipliers, and top the college leaderboard</p>
        </div>
      </div>

      {/* Tabs: Arena vs Leaderboard */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 22 }}>
        <button 
          className={`btn ${viewTab === 'arena' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setViewTab('arena')}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Bolt size={18} /> ⚡ Quiz Challenges
        </button>
        <button 
          className={`btn ${viewTab === 'leaderboard' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => { setViewTab('leaderboard'); fetchLeaderboard(); }}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Trophy size={18} /> 🏆 Campus Hall of Fame
        </button>
      </div>

      {/* VIEW: QUIZ ARENA */}
      {viewTab === 'arena' && (
        <div className="grid-3">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="badge badge-warning">⚡ Popular Arena</span>
                <span className="badge badge-success">+50 XP</span>
              </div>
              <h3 style={{ fontSize: '1.2rem', marginBottom: 6 }}>General Knowledge & Tech</h3>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 18 }}>
                Broad questions covering core computer science, logical reasoning, algorithms, and general affairs.
              </p>
            </div>
            <button className="btn btn-primary btn-block" onClick={() => startQuiz('General')}>
              🚀 Launch Quiz Challenge
            </button>
          </div>

          {subjects.map((sub, idx) => (
            <div key={idx} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="badge badge-primary">Department Exam</span>
                  <span className="badge badge-success">+50 XP</span>
                </div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: 6 }}>{sub}</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 18 }}>
                  Faculty-curated mid-term practice and semester revision multiple-choice questions.
                </p>
              </div>
              <button className="btn btn-primary btn-block" onClick={() => startQuiz(sub)}>
                🚀 Start {sub} Quiz
              </button>
            </div>
          ))}
        </div>
      )}

      {/* VIEW: CAMPUS LEADERBOARD */}
      {viewTab === 'leaderboard' && (
        <div className="card">
          <div className="card-header">
            <h3><Trophy size={20} color="#f59e0b" /> Campus Quiz Champions Leaderboard</h3>
            <span className="badge badge-warning">Top 10 High Scorers</span>
          </div>

          {loadingLeaderboard ? (
            <div className="skeleton" style={{ height: 200 }} />
          ) : leaderboard.length > 0 ? (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Student Name</th>
                    <th>Roll Number</th>
                    <th>Branch</th>
                    <th>Quizzes Completed</th>
                    <th>Total Correct Answers</th>
                    <th>Total XP</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((user, idx) => {
                    const isTop1 = idx === 0;
                    const isTop2 = idx === 1;
                    const isTop3 = idx === 2;

                    return (
                      <tr key={idx} style={{ background: isTop1 ? 'rgba(245, 158, 11, 0.05)' : 'transparent' }}>
                        <td>
                          {isTop1 ? (
                            <span style={{ fontSize: '1.2rem' }}>🥇</span>
                          ) : isTop2 ? (
                            <span style={{ fontSize: '1.2rem' }}>🥈</span>
                          ) : isTop3 ? (
                            <span style={{ fontSize: '1.2rem' }}>🥉</span>
                          ) : (
                            <strong>#{idx + 1}</strong>
                          )}
                        </td>
                        <td>
                          <strong>{user.name}</strong>
                          {isTop1 && <span className="badge badge-warning" style={{ marginLeft: 8 }}>Quiz Master</span>}
                        </td>
                        <td className="text-muted">{user.roll_number}</td>
                        <td><span className="badge badge-primary">{user.branch || 'BCA'}</span></td>
                        <td>{user.quizzes_taken}</td>
                        <td>
                          <strong style={{ color: 'var(--success)' }}>{user.total_score} Correct</strong>
                        </td>
                        <td>
                          <strong style={{ color: '#f59e0b' }}>⚡ {user.total_xp || 0} XP</strong>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No quiz results recorded on the leaderboard yet. Be the first to take a quiz!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
