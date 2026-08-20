import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { IndianRupee, Phone, CheckCircle, Search, Edit } from 'lucide-react';

export default function AdminFees() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [editingPhoneRoll, setEditingPhoneRoll] = useState(null);
  const [newPhone, setNewPhone] = useState('');

  useEffect(() => {
    fetchFeeReport();
  }, []);

  const fetchFeeReport = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load fee records');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateParentPhone = async (roll) => {
    try {
      await api.put('/admin/parent-phone', { roll_number: roll, phone: newPhone });
      toast.success('Parent phone number updated!');
      setEditingPhoneRoll(null);
      fetchFeeReport();
    } catch {
      toast.error('Failed to update phone number');
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 400 }} />;
  }

  const feeReport = data?.fee_report || [];
  const statsFees = data?.stats_fees || [0, 0];
  const [totalCollected, totalPending] = statsFees;

  const filtered = feeReport.filter(r => 
    r.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    r.roll_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      <div className="stats-grid mb-4">
        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#ecfdf5', color: '#10b981' }}>
            <IndianRupee size={28} />
          </div>
          <div>
            <div className="stat-label">Total Fee Collected</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>
              ₹{totalCollected.toLocaleString()}
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ background: '#fef2f2', color: '#ef4444' }}>
            <IndianRupee size={28} />
          </div>
          <div>
            <div className="stat-label">Outstanding Balances</div>
            <div className="stat-value" style={{ color: 'var(--danger)' }}>
              ₹{totalPending.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      <div className="card mb-4" style={{ padding: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Search size={18} color="var(--text-muted)" />
          <input 
            type="text" 
            className="form-control" 
            placeholder="Search student fee records by name or roll number..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ margin: 0 }}
          />
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>💰 Student Tuition Balances</h3>
        </div>
        {filtered.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Roll Number</th>
                  <th>Student Name</th>
                  <th>Total Billed</th>
                  <th>Amount Paid</th>
                  <th>Pending Balance</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((f) => {
                  const pending = f.total_committed - f.total_paid;
                  const isClear = pending <= 0;

                  return (
                    <tr key={f.roll_number}>
                      <td><code>{f.roll_number}</code></td>
                      <td><strong>{f.name}</strong></td>
                      <td>₹{f.total_committed.toLocaleString()}</td>
                      <td style={{ color: 'var(--success)' }}>₹{f.total_paid.toLocaleString()}</td>
                      <td style={{ color: isClear ? 'var(--success)' : 'var(--danger)', fontWeight: 700 }}>
                        ₹{pending.toLocaleString()}
                      </td>
                      <td>
                        <span className={`badge ${isClear ? 'badge-success' : 'badge-danger'}`}>
                          {isClear ? 'Settled' : 'Dues Pending'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>No fee records found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
