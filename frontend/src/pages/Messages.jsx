import { useState, useEffect } from 'react';
import api from '../api/client';
import toast from 'react-hot-toast';
import { MessageSquare, Send, Reply, User, CheckCircle, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Messages() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Send Doubt State (Student)
  const [selectedTeacher, setSelectedTeacher] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  // Reply State (Faculty)
  const [replyingId, setReplyingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    try {
      const res = await api.get('/messages');
      setMessages(res.data.messages || []);
      setTeachers(res.data.teachers || []);
      if (res.data.teachers?.length > 0) {
        setSelectedTeacher(res.data.teachers[0].name);
        setSubject(res.data.teachers[0].subject || 'General');
      }
    } catch {
      toast.error('Failed to load doubts forum');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message) return;
    setSending(true);
    try {
      const tObj = teachers.find(t => t.name === selectedTeacher);
      await api.post('/messages/send', {
        receiver_name: selectedTeacher,
        receiver_roll: tObj ? tObj.roll_number : '1',
        subject,
        message
      });
      toast.success('Academic doubt sent directly to instructor!');
      setMessage('');
      fetchMessages();
    } catch {
      toast.error('Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const handleSendReply = async (msgId) => {
    if (!replyText) return;
    setSendingReply(true);
    try {
      await api.post(`/messages/reply/${msgId}`, { reply: replyText });
      toast.success('Reply dispatched to student!');
      setReplyingId(null);
      setReplyText('');
      fetchMessages();
    } catch {
      toast.error('Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const isTeacher = user?.role === 'teacher';

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Student & Faculty Q&A Doubts Forum</h2>
          <p>{isTeacher ? 'Answer academic doubts submitted by your enrolled students' : 'Ask questions and clarify subject concepts directly with your instructors'}</p>
        </div>
      </div>

      <div className="grid-2-1">
        {/* Messages Stream */}
        <div className="card">
          <div className="card-header">
            <h3><MessageSquare size={18} className="text-primary" /> Conversation Thread</h3>
          </div>

          {messages.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxHeight: 520, overflowY: 'auto' }}>
              {messages.map((m) => (
                <div 
                  key={m.id} 
                  style={{ 
                    background: 'var(--bg-input)', 
                    padding: 16, 
                    borderRadius: 'var(--radius-md)', 
                    border: '1px solid var(--border)' 
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <div>
                      <strong style={{ fontSize: '0.95rem' }}>{m.sender_name}</strong>
                      <span className="text-muted" style={{ fontSize: '0.75rem', marginLeft: 8 }}>
                        ({m.sender_roll}) ➔ To: <strong>{m.receiver_name}</strong>
                      </span>
                    </div>
                    <span className="badge badge-primary">{m.subject}</span>
                  </div>

                  <p style={{ margin: '8px 0', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                    {m.message}
                  </p>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    📅 {m.timestamp}
                  </div>

                  {/* Reply section */}
                  {m.reply ? (
                    <div style={{ marginTop: 12, padding: 12, background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)', borderLeft: '4px solid var(--success)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <strong style={{ fontSize: '0.85rem', color: 'var(--success-text)' }}>
                          👨‍🏫 Faculty Response ({m.receiver_name}):
                        </strong>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{m.reply_timestamp}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                        {m.reply}
                      </p>
                    </div>
                  ) : isTeacher ? (
                    <div style={{ marginTop: 12 }}>
                      {replyingId === m.id ? (
                        <div>
                          <textarea 
                            className="form-control" 
                            rows={2} 
                            placeholder="Write your explanation / answer..."
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                          />
                          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                            <button 
                              className="btn btn-success btn-sm" 
                              onClick={() => handleSendReply(m.id)}
                              disabled={sendingReply}
                            >
                              <Send size={14} /> Send Reply
                            </button>
                            <button className="btn btn-outline btn-sm" onClick={() => setReplyingId(null)}>
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button className="btn btn-outline btn-sm" onClick={() => { setReplyingId(m.id); setReplyText(''); }}>
                          <Reply size={14} /> Answer this Doubt
                        </button>
                      )}
                    </div>
                  ) : (
                    <div style={{ marginTop: 8, fontSize: '0.75rem', color: 'var(--warning-text)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={12} /> Awaiting faculty review...
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No questions or doubts posted yet.</p>
            </div>
          )}
        </div>

        {/* Student Ask Question Box */}
        {!isTeacher && (
          <div className="card" style={{ height: 'fit-content' }}>
            <div className="card-header">
              <h3><Send size={18} className="text-success" /> Ask Faculty a Question</h3>
            </div>
            <form onSubmit={handleSendMessage}>
              <div className="form-group">
                <label>Select Subject Instructor</label>
                <select 
                  className="form-control"
                  value={selectedTeacher}
                  onChange={(e) => {
                    setSelectedTeacher(e.target.value);
                    const t = teachers.find(x => x.name === e.target.value);
                    if (t) setSubject(t.subject || 'General');
                  }}
                >
                  {teachers.map((t) => (
                    <option key={t.roll_number} value={t.name}>
                      {t.name} ({t.subject || 'Faculty'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Doubt Topic / Subject</label>
                <input 
                  type="text" 
                  className="form-control" 
                  value={subject} 
                  onChange={(e) => setSubject(e.target.value)} 
                  required 
                />
              </div>

              <div className="form-group">
                <label>Question Statement / Query</label>
                <textarea 
                  className="form-control" 
                  rows={4} 
                  placeholder="Explain your doubt, topic reference, or exam clarification question..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required 
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={sending}>
                {sending ? 'Sending Query...' : '🚀 Submit Doubt to Faculty'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
