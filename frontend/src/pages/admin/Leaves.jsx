import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { FileText, CheckCircle, XCircle, Sparkles, ExternalLink } from 'lucide-react';

export default function AdminLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaves();
  }, []);

  const fetchLeaves = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setLeaves(res.data.leaves || []);
    } catch {
      toast.error('Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.put(`/admin/leaves/${id}/${status}`);
      toast.success(`Leave request marked as ${status}`);
      fetchLeaves();
    } catch {
      toast.error('Failed to update leave status');
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Student Leave Approvals</h2>
          <p>Review leave applications, AI medical OCR scan results, and manage student absences</p>
        </div>
      </div>

      <div className="card">
        {leaves.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Roll / Name</th>
                  <th>Leave Duration</th>
                  <th>Reason</th>
                  <th>AI Medical OCR Analysis</th>
                  <th>Medical Attachment</th>
                  <th>Current Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td>
                      <strong>{l.name}</strong>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>{l.roll_number}</div>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.85rem' }}>{l.from_date} to {l.to_date}</span>
                    </td>
                    <td style={{ maxWidth: 220 }}>
                      <span style={{ fontSize: '0.85rem' }}>{l.reason}</span>
                    </td>
                    <td>
                      {l.ai_analysis ? (
                        <div style={{ fontSize: '0.78rem', color: l.status === 'Auto-Approved' ? 'var(--success)' : 'var(--primary)' }}>
                          🤖 {l.ai_analysis}
                        </div>
                      ) : (
                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>No document</span>
                      )}
                    </td>
                    <td>
                      {l.document ? (
                        <a 
                          href={`/static/documents/${l.document}`} 
                          target="_blank" 
                          rel="noreferrer"
                          className="btn btn-outline btn-sm"
                        >
                          <ExternalLink size={12} /> View File
                        </a>
                      ) : (
                        <span className="text-muted" style={{ fontSize: '0.75rem' }}>None</span>
                      )}
                    </td>
                    <td>
                      <span className={`badge ${l.status === 'Auto-Approved' || l.status === 'Approved' ? 'badge-success' : l.status === 'Pending' ? 'badge-warning' : 'badge-danger'}`}>
                        {l.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button 
                          className="btn btn-success btn-sm" 
                          onClick={() => handleUpdateStatus(l.id, 'Approved')}
                          disabled={l.status === 'Approved' || l.status === 'Auto-Approved'}
                        >
                          <CheckCircle size={14} /> Approve
                        </button>
                        <button 
                          className="btn btn-danger btn-sm" 
                          onClick={() => handleUpdateStatus(l.id, 'Rejected')}
                          disabled={l.status === 'Rejected'}
                        >
                          <XCircle size={14} /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>No student leave requests on file.</p>
          </div>
        )}
      </div>
    </div>
  );
}
