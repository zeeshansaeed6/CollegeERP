import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { UserPlus, Search, Edit2, Trash2, X } from 'lucide-react';

export default function AdminStudents() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Form State
  const [roll, setRoll] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [feeAmount, setFeeAmount] = useState('30000');
  const [branch, setBranch] = useState('BCA');
  const [year, setYear] = useState('1st Year');
  const [parentPhone, setParentPhone] = useState('+919392701288');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setStudents(res.data.students || []);
    } catch {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('roll', roll);
      formData.append('name', name);
      formData.append('password', password);
      formData.append('fee_amount', feeAmount);
      formData.append('branch', branch);
      formData.append('year', year);
      formData.append('parent_phone', parentPhone);

      await api.post('/admin/students/add', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(`Student ${name} added successfully!`);
      setShowAddModal(false);
      resetForm();
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add student');
    }
  };

  const handleEditStudent = async (e) => {
    e.preventDefault();
    try {
      await api.put(`/admin/students/${selectedStudent.roll_number}`, {
        name,
        email,
        phone,
        branch,
        year,
        fee_amount: feeAmount
      });
      toast.success('Student details updated!');
      setShowEditModal(false);
      fetchStudents();
    } catch {
      toast.error('Failed to update student');
    }
  };

  const handleDeleteStudent = async (rollNum) => {
    if (!window.confirm(`Are you sure you want to remove student with Roll No: ${rollNum}?`)) return;
    try {
      await api.delete(`/admin/students/${rollNum}`);
      toast.success(`Student ${rollNum} removed`);
      fetchStudents();
    } catch {
      toast.error('Failed to delete student');
    }
  };

  const openEditModal = (st) => {
    setSelectedStudent(st);
    setName(st.name || '');
    setEmail(st.email || '');
    setPhone(st.phone || '');
    setBranch(st.branch || 'BCA');
    setYear(st.year || '1st Year');
    setFeeAmount(st.fee || '30000');
    setShowEditModal(true);
  };

  const resetForm = () => {
    setRoll('');
    setName('');
    setPassword('');
    setFeeAmount('30000');
    setBranch('BCA');
    setYear('1st Year');
    setParentPhone('+919392701288');
    setEmail('');
    setPhone('');
  };

  const filtered = students.filter(s => 
    s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.roll_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.branch?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Student Directory</h2>
          <p>Manage enrolled students, academic branches, and parent contacts</p>
        </div>
        <button className="btn btn-primary" onClick={() => { resetForm(); setShowAddModal(true); }}>
          <UserPlus size={16} /> Enroll New Student
        </button>
      </div>

      {/* Search Filter Box */}
      <div className="card mb-4" style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Search size={18} color="var(--text-muted)" />
          <input 
            type="text" 
            className="form-control" 
            placeholder="Search by student name, roll number, or department..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ margin: 0 }}
          />
        </div>
      </div>

      {/* Students Table */}
      <div className="card">
        {loading ? (
          <div className="skeleton" style={{ height: 300 }} />
        ) : filtered.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Roll Number</th>
                  <th>Full Name</th>
                  <th>Branch / Year</th>
                  <th>Contact Email</th>
                  <th>Parent Phone</th>
                  <th>Tuition Fee</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.roll_number}>
                    <td><code>{s.roll_number}</code></td>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.branch || 'BCA'} - {s.year || '1st Year'}</td>
                    <td className="text-muted">{s.email || 'N/A'}</td>
                    <td>{s.phone || '+919392701288'}</td>
                    <td><strong>₹{s.current_fee?.toLocaleString() || '30,000'}</strong></td>
                    <td>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-outline btn-sm" onClick={() => openEditModal(s)}>
                          <Edit2 size={14} /> Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteStudent(s.roll_number)}>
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
            <p>No matching student records found.</p>
          </div>
        )}
      </div>

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowAddModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3>Enroll New Student</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAddStudent}>
              <div className="form-row">
                <div className="form-group">
                  <label>Roll Number (Unique ID)</label>
                  <input type="text" className="form-control" value={roll} onChange={(e) => setRoll(e.target.value)} placeholder="Ex: 2601" required />
                </div>
                <div className="form-group">
                  <label>Full Student Name</label>
                  <input type="text" className="form-control" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Rahul Sharma" required />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Initial Login Password</label>
                  <input type="password" className="form-control" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Semester Tuition Fee (₹)</label>
                  <input type="number" className="form-control" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} required />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Academic Branch</label>
                  <select className="form-control" value={branch} onChange={(e) => setBranch(e.target.value)}>
                    <option>BCA</option>
                    <option>B.Sc Computer Science</option>
                    <option>B.Com</option>
                    <option>BBA</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Year</label>
                  <select className="form-control" value={year} onChange={(e) => setYear(e.target.value)}>
                    <option>1st Year</option>
                    <option>2nd Year</option>
                    <option>3rd Year</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Parent Mobile (For SMS Alerts)</label>
                <input type="tel" className="form-control" value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} required />
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2">
                Save & Create Student
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {showEditModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowEditModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3>Edit Student: {selectedStudent?.roll_number}</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleEditStudent}>
              <div className="form-group">
                <label>Full Student Name</label>
                <input type="text" className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input type="tel" className="form-control" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Branch</label>
                  <input type="text" className="form-control" value={branch} onChange={(e) => setBranch(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Year</label>
                  <input type="text" className="form-control" value={year} onChange={(e) => setYear(e.target.value)} />
                </div>
              </div>

              <div className="form-group">
                <label>Semester Tuition Fee (₹)</label>
                <input type="number" className="form-control" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)} />
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2">
                Update Student Details
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
