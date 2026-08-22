import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Briefcase, Plus, Building2, Calendar, CheckCircle, XCircle, X } from 'lucide-react';

export default function AdminPlacements() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form State
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [packageAmount, setPackageAmount] = useState('6.5 LPA');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    fetchPlacementData();
  }, []);

  const fetchPlacementData = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load placement records');
    } finally {
      setLoading(false);
    }
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/jobs/add', {
        company,
        title,
        package: packageAmount,
        deadline,
        description
      });
      toast.success('Job opportunity posted to placement portal!');
      setShowAddModal(false);
      resetForm();
      fetchPlacementData();
    } catch {
      toast.error('Failed to post job opportunity');
    }
  };

  const handleUpdateStatus = async (appId, status) => {
    try {
      await api.put(`/admin/jobs/${appId}/${status}`);
      toast.success(`Application marked as ${status}`);
      fetchPlacementData();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const resetForm = () => {
    setCompany('');
    setTitle('');
    setPackageAmount('6.5 LPA');
    setDeadline('');
    setDescription('');
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const jobs = data?.jobs || [];
  const jobApps = data?.job_apps || [];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Placement Cell & Corporate Hiring</h2>
          <p>Post job openings and manage student interview shortlists</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> Post Hiring Drive
        </button>
      </div>

      <div className="grid-1-1 mb-4">
        {/* Active Jobs Grid */}
        <div className="card">
          <div className="card-header">
            <h3><Building2 size={18} className="text-primary" /> Active Job Drives</h3>
          </div>
          {jobs.length > 0 ? (
            <div style={{ maxHeight: 380, overflowY: 'auto' }}>
              {jobs.map((j) => (
                <div key={j.id} style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 'var(--radius-md)', marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <strong style={{ fontSize: '1rem' }}>{j.title}</strong>
                    <span style={{ fontWeight: 800, color: 'var(--success)' }}>{j.package}</span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 8 }}>
                    🏢 {j.company} | 📅 Deadline: {j.deadline}
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-muted)' }}>{j.description}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No active job drives posted.</p>
            </div>
          )}
        </div>

        {/* Student Applicants Review */}
        <div className="card">
          <div className="card-header">
            <h3>👥 Student Applicants & Review</h3>
          </div>
          {jobApps.length > 0 ? (
            <div className="table-container" style={{ maxHeight: 380, overflowY: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Student Name</th>
                    <th>Company / Role</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {jobApps.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <strong>{a.name}</strong>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{a.student_roll}</div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.85rem' }}>{a.company}</span>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{a.title}</div>
                      </td>
                      <td>
                        <span className={`badge ${a.status === 'Shortlisted' ? 'badge-success' : a.status === 'Rejected' ? 'badge-danger' : 'badge-warning'}`}>
                          {a.status}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-success btn-sm" onClick={() => handleUpdateStatus(a.id, 'Shortlisted')}>
                            <CheckCircle size={12} />
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleUpdateStatus(a.id, 'Rejected')}>
                            <XCircle size={12} />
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
              <p>No student applications submitted yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Post Job Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowAddModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3>Post New Campus Placement Drive</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handlePostJob}>
              <div className="form-row">
                <div className="form-group">
                  <label>Hiring Company</label>
                  <input type="text" className="form-control" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Ex: Infosys" required />
                </div>
                <div className="form-group">
                  <label>Job Designation</label>
                  <input type="text" className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Software Engineer" required />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Salary Package (CTC)</label>
                  <input type="text" className="form-control" value={packageAmount} onChange={(e) => setPackageAmount(e.target.value)} placeholder="Ex: 8.5 LPA" required />
                </div>
                <div className="form-group">
                  <label>Application Deadline</label>
                  <input type="date" className="form-control" value={deadline} onChange={(e) => setDeadline(e.target.value)} required />
                </div>
              </div>

              <div className="form-group">
                <label>Job Description & Eligibility</label>
                <textarea className="form-control" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Skill requirements, interview rounds, etc." required />
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2">
                Publish Opportunity
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
