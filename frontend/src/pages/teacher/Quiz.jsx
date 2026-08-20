import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { HelpCircle, Plus, CheckCircle } from 'lucide-react';

export default function TeacherQuiz() {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);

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
      toast.success('Question added to your subject challenge pool!');
      setQuestion('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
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
      <div className="page-header">
        <div>
          <h2>Subject Quiz & Challenge Pool</h2>
          <p>Create multiple-choice questions for students to practice and earn XP</p>
        </div>
      </div>

      <div className="grid-2-1">
        {/* Add Question Form */}
        <div className="card">
          <div className="card-header">
            <h3><Plus size={18} className="text-primary" /> Add Multiple Choice Question</h3>
          </div>
          <form onSubmit={handleAddQuestion}>
            <div className="form-group">
              <label>Question Prompt</label>
              <textarea 
                className="form-control" 
                rows={2} 
                placeholder="Ex: What is the time complexity of binary search?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                required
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

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={adding}>
              {adding ? 'Saving Question...' : '⚡ Add Question to Pool'}
            </button>
          </form>
        </div>

        {/* Existing Question Pool */}
        <div className="card">
          <div className="card-header">
            <h3><HelpCircle size={18} className="text-warning" /> Active Question Bank</h3>
          </div>
          {questions.length > 0 ? (
            <div style={{ maxHeight: 380, overflowY: 'auto' }}>
              {questions.map((q, idx) => (
                <div key={q.id} style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 'var(--radius-md)', marginBottom: 12 }}>
                  <strong style={{ fontSize: '0.92rem' }}>{idx + 1}. {q.question}</strong>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <div>A) {q.option_a}</div>
                    <div>B) {q.option_b}</div>
                    <div>C) {q.option_c}</div>
                  </div>
                  <div style={{ color: 'var(--success)', fontWeight: 700, marginTop: 8, fontSize: '0.78rem' }}>
                    Correct Answer: ({q.correct_option?.toUpperCase()})
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No questions added to the bank yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
