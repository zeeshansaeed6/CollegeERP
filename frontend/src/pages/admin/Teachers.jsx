import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { UserCheck, Plus, Edit2, Trash2, X, BookOpen } from 'lucide-react';

export default function AdminTeachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  // Form State
  const [id, setId] = useState('');
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setTeachers(res.data.teachers || []);
    } catch {
      toast.error('Failed to load faculty directory');
    } finally {
      setLoading(false);
    }
  };

  const handleAddTeacher = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/teachers/add', { id, name, subject, email, password });
      toast.success(`Faculty ${name} registered!`);
      setShowAddModal(false);
      resetForm();
      fetchTeachers();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add faculty');
    }
  };

  const handleEditTeacher = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/teachers/${selectedTeacher.roll_number}`, { name, subject, email, password });
      toast.success('Faculty details updated!');
      setShowEditModal(false);
      fetchTeachers();
    } catch {
      toast.error('Failed to update faculty');
    }
  };

  const handleDeleteTeacher = async (teacherId) => {
    if (!window.confirm(`Are you sure you want to remove faculty member ID: ${teacherId}?`)) return;
    try {
      await api.delete(`/admin/teachers/${teacherId}`);
      toast.success('Faculty member removed');
      fetchTeachers();
    } catch {
      toast.error('Failed to delete faculty');
    }
  };

  const openEditModal = (t) => {
    setSelectedTeacher(t);
    setName(t.name || '');
    setSubject(t.subject || '');
    setEmail(t.email || '');
    setPassword('');
    setShowEditModal(true);
  };

  const resetForm = () => {
    setId('');
    setName('');
    setSubject('');
    setEmail('');
    setPassword('');
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Faculty & Department Directory</h2>
          <p>Assign departmental roles, subjects, and instructor logins</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowAddModal(true); }}>
          <Plus size={16} /> Register Faculty Member
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="skeleton" style={{ height: 280 }} />
        ) : teachers.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Faculty ID</th>
                  <th>Full Name</th>
                  <th>Department / Subject</th>
                  <th>Email</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t) => (
                  <tr key={t.roll_number}>
                    <td><code>{t.roll_number}</code></td>
                    <td><strong>{t.name}</strong></td>
                    <td><span className="badge badge-primary"><BookOpen size={12} /> {t.subject || 'General'}</span></td>
                    <td className="text-muted">{t.email || 'N/A'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => openEditModal(t)}>
                          <Edit2 size={14} /> Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTeacher(t.roll_number)}>
                          <Trash2 size={14} />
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
            <p>No faculty members registered yet.</p>
          </div>
        )}
      </div>

      {/* Add Teacher Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowAddModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3>Register New Faculty Member</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAddTeacher}>
              <div className="form-row">
                <div className="form-group">
                  <label>Faculty ID (Unique)</label>
                  <input type="text" className="form-control" value={id} onChange={(e) => setId(e.target.value)} placeholder="Ex: T105" required />
                </div>
                <div className="form-group">
                  <label>Full Name</label>
                  <input type="text" className="form-control" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Prof. Ananya Roy" required />
                </div>
              </div>

              <div className="form-group">
                <label>Assigned Department Subject</label>
                <input type="text" className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Ex: Machine Learning" required />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Email Address</label>
                  <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="faculty@college.edu" />
                </div>
                <div className="form-group">
                  <label>Initial Login Password</label>
                  <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2">
                Save & Register Faculty
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Teacher Modal */}
      {showEditModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowEditModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3>Edit Faculty: {selectedTeacher?.roll_number}</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleEditTeacher}>
              <div className="form-group">
                <label>Full Faculty Name</label>
                <input type="text" className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Teaching Subject</label>
                <input type="text" className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Official Email</label>
                <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Reset Password (leave empty to retain current)</label>
                <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2">
                Save Updates
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
