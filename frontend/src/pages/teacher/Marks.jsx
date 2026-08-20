import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Award, Plus, CheckCircle } from 'lucide-react';

export default function TeacherMarks() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [roll, setRoll] = useState('');
  const [semester, setSemester] = useState('Sem 1');
  const [subject, setSubject] = useState('');
  const [score, setScore] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const res = await api.get('/teacher/dashboard');
      setStudents(res.data.students || []);
      setSubject(res.data.subject || 'General');
      if (res.data.students?.length > 0) {
        setRoll(res.data.students[0].roll_number);
      }
    } catch {
      toast.error('Failed to load students list');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMark = async (e) => {
    e.preventDefault();
    if (!roll || !score) {
      toast.error('Please fill all fields');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/admin/marks/add', {
        roll,
        semester,
        subject,
        score: parseInt(score)
      });
      toast.success(`Marks of ${score}/100 recorded for Roll No: ${roll}`);
      setScore('');
    } catch {
      toast.error('Failed to record student marks');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Academic Marks Grading</h2>
          <p>Assign semester examination scores to enrolled students</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 540 }}>
        <div className="card-header">
          <h3><Award size={18} className="text-primary" /> Grade Student Examination</h3>
        </div>
        <form onSubmit={handleAddMark}>
          <div className="form-group">
            <label>Select Enrolled Student</label>
            <select className="form-control" value={roll} onChange={(e) => setRoll(e.target.value)}>
              {students.map((s) => (
                <option key={s.roll_number} value={s.roll_number}>
                  {s.name} ({s.roll_number}) - {s.branch || 'BCA'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Semester</label>
              <select className="form-control" value={semester} onChange={(e) => setSemester(e.target.value)}>
                <option>Sem 1</option>
                <option>Sem 2</option>
                <option>Sem 3</option>
                <option>Sem 4</option>
                <option>Sem 5</option>
                <option>Sem 6</option>
              </select>
            </div>
            <div className="form-group">
              <label>Teaching Subject</label>
              <input type="text" className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)} required />
            </div>
          </div>

          <div className="form-group">
            <label>Score Awarded (Out of 100)</label>
            <input 
              type="number" 
              className="form-control" 
              placeholder="Ex: 85"
              min={0}
              max={100}
              value={score} 
              onChange={(e) => setScore(e.target.value)} 
              required 
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={submitting}>
            {submitting ? 'Recording Grade...' : '📝 Commit Grade to Record'}
          </button>
        </form>
      </div>
    </div>
  );
}
