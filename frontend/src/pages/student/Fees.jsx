import { useState, useEffect } from 'react';
import api, { downloadPdf } from '../../api/client';
import toast from 'react-hot-toast';
import { CreditCard, QrCode, Building, CheckCircle, Download, X, Lock } from 'lucide-react';

export default function Fees() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Payment Modal State
  const [showModal, setShowModal] = useState(false);
  const [selectedSem, setSelectedSem] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [paymentTab, setPaymentTab] = useState('upi'); // 'upi' | 'card' | 'netbanking'
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchFees();
  }, []);

  const fetchFees = async () => {
    try {
      const res = await api.get('/student/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load fee ledger');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenPayment = (sem) => {
    const due = sem.total_fee - sem.paid_fee;
    if (due <= 0) {
      toast.success('Fee for this semester is already fully settled!');
      return;
    }
    setSelectedSem(sem);
    setPaymentAmount(due);
    setShowModal(true);
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    setProcessing(true);
    try {
      const res = await api.post('/student/fees/pay', {
        semester: selectedSem.semester,
        amount: paymentAmount,
        payment_method: paymentTab === 'upi' ? 'UPI / QR' : paymentTab === 'card' ? 'Credit/Debit Card' : 'Net Banking'
      });

      toast.success(`Payment of ₹${paymentAmount} processed successfully! +100 XP`);
      setShowModal(false);
      fetchFees();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment failed to process');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const semFees = data?.sem_fees || [];
  const feeHistory = data?.fee_history || [];
  const totalDue = data?.total_due || 0;

  return (
    <div className="animate-fade-in">
      {/* Fee Overview Top Card */}
      <div className="card mb-4" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)', color: 'white', border: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: 1, opacity: 0.7 }}>Tuition Account Status</span>
            <h2 style={{ fontSize: '2.4rem', fontWeight: 800, margin: '6px 0 0 0', color: totalDue > 0 ? '#f87171' : '#4ade80' }}>
              ₹{totalDue.toLocaleString()}
            </h2>
            <p style={{ margin: 0, opacity: 0.8, fontSize: '0.9rem' }}>
              {totalDue > 0 ? 'Total Pending Academic Fee' : 'All semester fees are fully settled!'}
            </p>
          </div>
          <div>
            <span className="badge badge-success" style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
              🔒 256-Bit SSL Encrypted Gateway
            </span>
          </div>
        </div>
      </div>

      {/* Semester Breakdown Cards */}
      <div className="page-header" style={{ marginBottom: 16 }}>
        <h3>Semester Fee Ledger</h3>
      </div>

      <div className="grid-3 mb-4">
        {semFees.map((sem) => {
          const due = sem.total_fee - sem.paid_fee;
          const isPaid = due <= 0;

          return (
            <div key={sem.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <h4 style={{ margin: 0, fontSize: '1.15rem' }}>{sem.semester}</h4>
                  <span className={`badge ${isPaid ? 'badge-success' : 'badge-danger'}`}>
                    {isPaid ? 'Fully Paid' : `Due: ₹${due.toLocaleString()}`}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Total Fee:</span>
                    <strong>₹{sem.total_fee.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Paid Amount:</span>
                    <strong style={{ color: 'var(--success)' }}>₹{sem.paid_fee.toLocaleString()}</strong>
                  </div>
                </div>
              </div>

              <div>
                {isPaid ? (
                  <button className="btn btn-outline btn-block" disabled style={{ color: 'var(--success)', borderColor: 'var(--success)' }}>
                    <CheckCircle size={16} /> Settled
                  </button>
                ) : (
                  <button 
                    className="btn btn-primary btn-block"
                    onClick={() => handleOpenPayment(sem)}
                  >
                    💳 Pay ₹{due.toLocaleString()} Now
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Transaction History Table */}
      <div className="card">
        <div className="card-header">
          <h3>📜 Transaction & Receipt History</h3>
        </div>
        {feeHistory.length > 0 ? (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Amount Paid</th>
                  <th>Payment Details</th>
                  <th>Timestamp</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {feeHistory.map((tx) => (
                  <tr key={tx.id}>
                    <td><code>{tx.transaction_id}</code></td>
                    <td><strong style={{ color: 'var(--success)' }}>₹{tx.amount.toLocaleString()}</strong></td>
                    <td>{tx.status}</td>
                    <td className="text-muted">{tx.date_paid}</td>
                    <td>
                      <button 
                        type="button"
                        onClick={async () => {
                          try {
                            toast.loading('Downloading receipt...', { id: 'rcpt-dl' });
                            await downloadPdf(`/download/receipt/${tx.id}`, `Receipt_${tx.transaction_id}.pdf`);
                            toast.success('Fee Receipt downloaded!', { id: 'rcpt-dl' });
                          } catch (err) {
                            toast.error('Failed to download receipt', { id: 'rcpt-dl' });
                          }
                        }}
                        className="btn btn-outline btn-sm"
                        style={{ cursor: 'pointer' }}
                      >
                        <Download size={14} /> PDF Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <p>No transaction history recorded yet.</p>
          </div>
        )}
      </div>

      {/* Payment Gateway Modal */}
      {showModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <div className="modal-content animate-scale-in" style={{ maxWidth: 480, padding: 0, overflow: 'hidden' }}>
            <div style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)', color: 'white', padding: '24px 28px', position: 'relative' }}>
              <button 
                onClick={() => setShowModal(false)}
                style={{ position: 'absolute', top: 20, right: 20, background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
              <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 1, opacity: 0.7 }}>
                NSDC Secure Checkout
              </span>
              <h3 style={{ margin: '4px 0 0 0', color: 'white', fontSize: '1.25rem' }}>{selectedSem?.semester} Tuition Fee</h3>
              <div style={{ marginTop: 12, display: 'inline-block', background: 'rgba(255,255,255,0.12)', padding: '6px 16px', borderRadius: 8, fontSize: '1.3rem', fontWeight: 800 }}>
                ₹{paymentAmount.toLocaleString()}
              </div>
            </div>

            <div style={{ padding: 28 }}>
              {/* Custom Partial Payment Input */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span>Custom Payment Amount (₹)</span>
                  <span style={{ color: 'var(--text-muted)' }}>Max Due: ₹{(selectedSem?.total_fee - selectedSem?.paid_fee).toLocaleString()}</span>
                </label>
                <input 
                  type="number"
                  className="form-control"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Math.max(1, Math.min(selectedSem?.total_fee - selectedSem?.paid_fee, Number(e.target.value))))}
                  min="100"
                  max={selectedSem?.total_fee - selectedSem?.paid_fee}
                  style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary)' }}
                  required
                />
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <button 
                    type="button" 
                    className="btn btn-outline btn-sm"
                    style={{ flex: 1, padding: '4px 6px', fontSize: '0.75rem' }}
                    onClick={() => setPaymentAmount(Math.round((selectedSem?.total_fee - selectedSem?.paid_fee) * 0.25))}
                  >
                    25%
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-outline btn-sm"
                    style={{ flex: 1, padding: '4px 6px', fontSize: '0.75rem' }}
                    onClick={() => setPaymentAmount(Math.round((selectedSem?.total_fee - selectedSem?.paid_fee) * 0.50))}
                  >
                    50%
                  </button>
                  <button 
                    type="button" 
                    className="btn btn-outline btn-sm"
                    style={{ flex: 1, padding: '4px 6px', fontSize: '0.75rem' }}
                    onClick={() => setPaymentAmount(selectedSem?.total_fee - selectedSem?.paid_fee)}
                  >
                    Full Due (100%)
                  </button>
                </div>
              </div>

              {/* Payment Methods Tabs */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 20 }}>
                <button 
                  type="button" 
                  className={`btn ${paymentTab === 'upi' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '8px 4px', fontSize: '0.8rem', flexDirection: 'column', gap: 4 }}
                  onClick={() => setPaymentTab('upi')}
                >
                  <QrCode size={18} /> UPI / QR
                </button>
                <button 
                  type="button" 
                  className={`btn ${paymentTab === 'card' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '8px 4px', fontSize: '0.8rem', flexDirection: 'column', gap: 4 }}
                  onClick={() => setPaymentTab('card')}
                >
                  <CreditCard size={18} /> Card
                </button>
                <button 
                  type="button" 
                  className={`btn ${paymentTab === 'netbanking' ? 'btn-primary' : 'btn-outline'}`}
                  style={{ padding: '8px 4px', fontSize: '0.8rem', flexDirection: 'column', gap: 4 }}
                  onClick={() => setPaymentTab('netbanking')}
                >
                  <Building size={18} /> NetBanking
                </button>
              </div>

              <form onSubmit={handleProcessPayment}>
                {paymentTab === 'upi' && (
                  <div style={{ textAlign: 'center', marginBottom: 20 }}>
                    <div style={{ background: 'var(--bg-input)', padding: 16, borderRadius: 'var(--radius-md)', border: '2px dashed var(--border)', display: 'inline-block', marginBottom: 12 }}>
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=upi://pay?pa=nsdc@upi%26pn=NSDC%26am=${paymentAmount}`} 
                        alt="UPI QR"
                        style={{ display: 'block' }}
                      />
                    </div>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0 }}>
                      Scan using Google Pay, PhonePe, or Paytm
                    </p>
                  </div>
                )}

                {paymentTab === 'card' && (
                  <div>
                    <div className="form-group">
                      <label style={{ fontSize: '0.8rem' }}>Card Number</label>
                      <input type="text" className="form-control" placeholder="4532 •••• •••• 8892" defaultValue="4532 9988 7766 1122" />
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label style={{ fontSize: '0.8rem' }}>Expiry Date</label>
                        <input type="text" className="form-control" placeholder="MM/YY" defaultValue="12/28" />
                      </div>
                      <div className="form-group">
                        <label style={{ fontSize: '0.8rem' }}>CVV</label>
                        <input type="password" className="form-control" placeholder="•••" defaultValue="123" maxLength={4} />
                      </div>
                    </div>
                  </div>
                )}

                {paymentTab === 'netbanking' && (
                  <div className="form-group">
                    <label style={{ fontSize: '0.8rem' }}>Select Bank</label>
                    <select className="form-control">
                      <option>State Bank of India (SBI)</option>
                      <option>HDFC Bank</option>
                      <option>ICICI Bank</option>
                      <option>Axis Bank</option>
                    </select>
                  </div>
                )}

                <button type="submit" className="btn btn-success btn-block btn-lg" disabled={processing}>
                  <Lock size={16} /> {processing ? 'Verifying Transaction...' : `Pay ₹${paymentAmount.toLocaleString()} Now`}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
