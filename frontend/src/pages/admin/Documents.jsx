import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { FileCheck, ExternalLink, CheckCircle, XCircle } from 'lucide-react';

export default function AdminDocuments() {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDocs();
  }, []);

  const fetchDocs = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setDocs(res.data.pending_docs || []);
    } catch {
      toast.error('Failed to load pending documents');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (id, action) => {
    try {
      await api.put(`/admin/documents/${id}/${action}`);
      toast.success(`Document marked as ${action === 'approve' ? 'Verified' : 'Rejected'}`);
      fetchDocs();
    } catch {
      toast.error('Failed to update document status');
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Student DigiLocker Verification</h2>
          <p>Review and verify academic certificates, memos, and identity records submitted by students</p>
        </div>
      </div>

      <div className="card">
        {docs.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Roll Number</th>
                  <th>Student Name</th>
                  <th>Document Type</th>
                  <th>Upload Date</th>
                  <th>Preview File</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {docs.map((d) => (
                  <tr key={d.id}>
                    <td><code>{d.roll_number}</code></td>
                    <td><strong>{d.name}</strong></td>
                    <td><span className="badge badge-primary">{d.doc_type}</span></td>
                    <td className="text-muted">{d.upload_date}</td>
                    <td>
                      <a 
                        href={`/view_document/${d.filename}`} 
                        target="_blank" 
                        rel="noreferrer"
                        className="btn btn-outline btn-sm"
                      >
                        <ExternalLink size={14} /> Open Document
                      </a>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-success btn-sm" onClick={() => handleVerify(d.id, 'approve')}>
                          <CheckCircle size={14} /> Approve & Verify
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleVerify(d.id, 'reject')}>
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
            <p>All student documents have been verified!</p>
          </div>
        )}
      </div>
    </div>
  );
}
