import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { HelpCircle, Plus, CheckCircle, X, Sparkles } from 'lucide-react';

export default function TeacherQuiz() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State
  const [question, setQuestion] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [correctOption, setCorrectOption] = useState('a');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const res = await api.get('/teacher/dashboard');
      setQuestions(res.data.my_questions || []);
    } catch {
      toast.error('Failed to load quiz bank');
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      await api.post('/teacher/quiz/add', {
        question,
        option_a: optionA,
        option_b: optionB,
        option_c: optionC,
        correct_option: correctOption
      });
      toast.success('Question added to subject challenge pool!');
      setQuestion('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
      setShowAddModal(false);
      fetchQuestions();
    } catch {
      toast.error('Failed to add quiz question');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h2>Subject Quiz & Challenge Pool</h2>
          <p>Create multiple-choice questions for students to practice, take proctored tests, and earn XP</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> Add Quiz Question
        </button>
      </div>

      {/* Active Question Bank Card */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3><HelpCircle size={18} className="text-warning" style={{ display: 'inline', marginRight: 8 }} /> Active Question Bank</h3>
          <span className="badge badge-primary">{questions.length} Questions in Pool</span>
        </div>
        {questions.length > 0 ? (
          <div className="grid-auto" style={{ gap: 16 }}>
            {questions.map((q, idx) => (
              <div key={q.id} style={{ background: 'var(--bg-input)', padding: 18, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>Q{idx + 1}. {q.question}</strong>
                    <span className="badge badge-success">Active</span>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: 8, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div><strong>A:</strong> {q.option_a}</div>
                    <div><strong>B:</strong> {q.option_b}</div>
                    <div><strong>C:</strong> {q.option_c}</div>
                  </div>
                </div>
                <div style={{ color: 'var(--success)', fontWeight: 700, marginTop: 14, fontSize: '0.82rem', background: 'rgba(16, 185, 129, 0.1)', padding: '6px 12px', borderRadius: 'var(--radius-xs)', display: 'inline-block' }}>
                  ✓ Correct Answer: Option ({q.correct_option?.toUpperCase()})
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No questions added to the bank yet. Click "+ Add Quiz Question" to populate your subject pool!</p>
          </div>
        )}
      </div>

      {/* Add Question Popup Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowAddModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3><Plus size={20} className="text-primary" style={{ display: 'inline', marginRight: 8 }} /> Add Multiple Choice Question</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAddQuestion}>
              <div className="form-group">
                <label>Question Prompt</label>
                <textarea 
                  className="form-control" 
                  rows={3} 
                  placeholder="Ex: What is the time complexity of binary search?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>Option (A)</label>
                <input type="text" className="form-control" value={optionA} onChange={(e) => setOptionA(e.target.value)} placeholder="Ex: O(n)" required />
              </div>

              <div className="form-group">
                <label>Option (B)</label>
                <input type="text" className="form-control" value={optionB} onChange={(e) => setOptionB(e.target.value)} placeholder="Ex: O(log n)" required />
              </div>

              <div className="form-group">
                <label>Option (C)</label>
                <input type="text" className="form-control" value={optionC} onChange={(e) => setOptionC(e.target.value)} placeholder="Ex: O(n^2)" required />
              </div>

              <div className="form-group">
                <label>Correct Answer</label>
                <select className="form-control" value={correctOption} onChange={(e) => setCorrectOption(e.target.value)}>
                  <option value="a">Option (A)</option>
                  <option value="b">Option (B)</option>
                  <option value="c">Option (C)</option>
                </select>
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2" disabled={adding}>
                {adding ? 'Saving Question...' : '⚡ Add Question to Challenge Bank'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
