import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Megaphone, Mail, Plus, Send, Radio, X, BellRing, Sparkles } from 'lucide-react';

export default function AdminNotices() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals State
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);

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
      setShowNoticeModal(false);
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
      setShowEmailModal(false);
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
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h2>Announcements & Broadcast Hub</h2>
          <p>Publish campus circulars, alerts, and dispatch mass email broadcasts</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-primary" onClick={() => setShowNoticeModal(true)}>
            <Plus size={16} /> Post New Notice
          </button>
          <button className="btn btn-outline" onClick={() => setShowEmailModal(true)} style={{ color: 'var(--success)', borderColor: 'var(--success)' }}>
            <Radio size={16} /> Mass Email Broadcast
          </button>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="stats-grid mb-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#eff6ff', color: '#3b82f6' }}>
            <BellRing size={26} />
          </div>
          <div>
            <div className="stat-label">Active Campus Circulars</div>
            <div className="stat-value">{notices.length}</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#f5f3ff', color: '#8b5cf6' }}>
            <Sparkles size={26} />
          </div>
          <div>
            <div className="stat-label">Communication Channels</div>
            <div className="stat-value" style={{ fontSize: '1.25rem' }}>Portals • Email • SMS</div>
          </div>
        </div>
      </div>

      {/* Published Notices History */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>📜 Published Campus Circulars</h3>
          <span className="badge badge-primary">{notices.length} Total Notices</span>
        </div>
        {notices.length > 0 ? (
          <div>
            {notices.map((n) => (
              <div key={n.id} className="notice-item" style={{ padding: '16px 20px', borderRadius: 'var(--radius-md)', background: 'var(--bg-input)', marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                  <h4 style={{ fontSize: '1.05rem', margin: 0, color: 'var(--text-primary)' }}>{n.title}</h4>
                  <span className="notice-date badge badge-info">{n.date_posted}</span>
                </div>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>{n.message}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No notices published yet. Click "+ Post New Notice" to create one!</p>
          </div>
        )}
      </div>

      {/* Post Notice Popup Modal */}
      {showNoticeModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowNoticeModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3><Megaphone size={20} className="text-primary" style={{ display: 'inline', marginRight: 8 }} /> Post Portal Notice</h3>
              <button className="modal-close" onClick={() => setShowNoticeModal(false)}><X size={18} /></button>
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
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label>Notice Content</label>
                <textarea 
                  className="form-control" 
                  rows={5} 
                  placeholder="Detailed announcement text, deadlines, or room details..." 
                  value={message} 
                  onChange={(e) => setMessage(e.target.value)} 
                  required 
                />
              </div>
              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2" disabled={posting}>
                {posting ? 'Publishing Notice...' : '📢 Publish Notice to All Dashboards'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mass Email Broadcast Popup Modal */}
      {showEmailModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowEmailModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3><Radio size={20} className="text-warning" style={{ display: 'inline', marginRight: 8 }} /> Mass Email Broadcast</h3>
              <button className="modal-close" onClick={() => setShowEmailModal(false)}><X size={18} /></button>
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
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label>Email Body</label>
                <textarea 
                  className="form-control" 
                  rows={5} 
                  placeholder="Message body sent as BCC to all registered student email addresses..." 
                  value={emailBody} 
                  onChange={(e) => setEmailBody(e.target.value)} 
                  required 
                />
              </div>
              <button type="submit" className="btn btn-success btn-block btn-lg mt-2" disabled={broadcasting}>
                {broadcasting ? 'Dispatching Emails...' : '✉️ Send Mass Email Broadcast'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
