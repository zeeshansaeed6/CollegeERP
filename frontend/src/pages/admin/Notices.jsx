import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Megaphone, Mail, Plus, Send, Radio } from 'lucide-react';

export default function AdminNotices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Post Notice Form
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [posting, setPosting] = useState(false);

  // Broadcast Email Form
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [broadcasting, setBroadcasting] = useState(false);

  useEffect(() => {
    fetchNotices();
  }, []);

  const fetchNotices = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setNotices(res.data.notices || []);
    } catch {
      toast.error('Failed to load notices');
    } finally {
      setLoading(false);
    }
  };

  const handlePostNotice = async (e) => {
    e.preventDefault();
    setPosting(true);
    try {
      await api.post('/admin/notices/post', { title, message });
      toast.success('Notice published to student & parent dashboards!');
      setTitle('');
      setMessage('');
      fetchNotices();
    } catch {
      toast.error('Failed to publish notice');
    } finally {
      setPosting(false);
    }
  };

  const handleBroadcastEmail = async (e) => {
    e.preventDefault();
    setBroadcasting(true);
    try {
      const res = await api.post('/admin/email/broadcast', {
        subject: emailSubject,
        message: emailBody
      });
      toast.success(res.data.message || 'Broadcast email sent to all enrolled students!');
      setEmailSubject('');
      setEmailBody('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to dispatch broadcast email');
    } finally {
      setBroadcasting(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Announcements & Broadcast Hub</h2>
          <p>Publish dashboard notices and dispatch bulk email announcements</p>
        </div>
      </div>

      <div className="grid-1-1 mb-4">
        {/* Post Notice Card */}
        <div className="card">
          <div className="card-header">
            <h3><Megaphone size={18} className="text-primary" /> Post Portal Notice</h3>
          </div>
          <form onSubmit={handlePostNotice}>
            <div className="form-group">
              <label>Notice Headline</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Ex: Mid-Term Examination Schedule Released" 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label>Notice Content</label>
              <textarea 
                className="form-control" 
                rows={4} 
                placeholder="Detailed announcement text..." 
                value={message} 
                onChange={(e) => setMessage(e.target.value)} 
                required 
              />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={posting}>
              {posting ? 'Publishing...' : '📢 Publish Notice to Dashboards'}
            </button>
          </form>
        </div>

        {/* Broadcast Email Card */}
        <div className="card">
          <div className="card-header">
            <h3><Radio size={18} className="text-warning" /> Mass Email Broadcast</h3>
          </div>
          <form onSubmit={handleBroadcastEmail}>
            <div className="form-group">
              <label>Email Subject</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Ex: Urgent: Fee Due Date Extension" 
                value={emailSubject} 
                onChange={(e) => setEmailSubject(e.target.value)} 
                required 
              />
            </div>
            <div className="form-group">
              <label>Email Body</label>
              <textarea 
                className="form-control" 
                rows={4} 
                placeholder="Message body sent as BCC to all registered student emails..." 
                value={emailBody} 
                onChange={(e) => setEmailBody(e.target.value)} 
                required 
              />
            </div>
            <button type="submit" className="btn btn-success btn-block" disabled={broadcasting}>
              {broadcasting ? 'Dispatching Emails...' : '✉️ Send Mass Email Broadcast'}
            </button>
          </form>
        </div>
      </div>

      {/* Published Notices History */}
      <div className="card">
        <div className="card-header">
          <h3>📜 Published Notices History</h3>
        </div>
        {notices.length > 0 ? (
          <div>
            {notices.map((n) => (
              <div key={n.id} className="notice-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <h4>{n.title}</h4>
                  <span className="notice-date">{n.date_posted}</span>
                </div>
                <p>{n.message}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No notices published yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}
