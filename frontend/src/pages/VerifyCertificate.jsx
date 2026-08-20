import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import toast from 'react-hot-toast';
import { ShieldCheck, Search, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';

export default function VerifyCertificate() {
  const navigate = useNavigate();
  const [certHash, setCertHash] = useState('');
  const [result, setResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!certHash) return;
    setVerifying(true);
    setResult(null);
    try {
      const res = await api.post('/verify', { cert_hash: certHash });
      setResult(res.data);
      if (res.data.status === 'VALID') {
        toast.success('Certificate verified as AUTHENTIC on college ledger!');
      } else {
        toast.error('Invalid Hash: Record not found in ledger');
      }
    } catch {
      toast.error('Failed to connect to verification ledger');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-body)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card animate-scale-in" style={{ width: '100%', maxWidth: 560, padding: 36 }}>
        <button className="btn btn-outline btn-sm mb-3" onClick={() => navigate('/login')}>
          <ArrowLeft size={14} /> Return to Portal Login
        </button>

        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ width: 64, height: 64, background: 'var(--primary)', color: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
            <ShieldCheck size={32} />
          </div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Certificate Ledger Validator</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Verify the authenticity of student Bonafide certificates, degrees, and academic credentials using cryptographic SHA-256 hashes.
          </p>
        </div>

        <form onSubmit={handleVerify}>
          <div className="form-group">
            <label>Enter 64-Character SHA-256 Ledger Hash</label>
            <input 
              type="text" 
              className="form-control" 
              placeholder="Ex: a1b2c3d4e5f6..."
              value={certHash}
              onChange={(e) => setCertHash(e.target.value)}
              required 
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={verifying}>
            {verifying ? 'Scanning Ledger...' : '🔍 Authenticate Certificate'}
          </button>
        </form>

        {result && result.status === 'VALID' && (
          <div style={{ marginTop: 24, padding: 20, background: 'var(--success-bg)', border: '1px solid var(--success)', borderRadius: 'var(--radius-md)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--success-text)', marginBottom: 12 }}>
              <CheckCircle size={22} />
              <h4 style={{ margin: 0 }}>GENUINE & AUTHENTIC RECORD</h4>
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--success-text)', lineHeight: 1.6 }}>
              <div><strong>Student Name:</strong> {result.record?.name}</div>
              <div><strong>Roll Number:</strong> {result.record?.roll_number}</div>
              <div><strong>Course Branch:</strong> {result.record?.branch || 'BCA'}</div>
              <div><strong>Document Type:</strong> {result.record?.cert_type}</div>
              <div><strong>Issued Date:</strong> {result.record?.issued_date}</div>
            </div>
          </div>
        )}

        {result && result.status === 'INVALID' && (
          <div style={{ marginTop: 24, padding: 20, background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--danger-text)', marginBottom: 6 }}>
              <XCircle size={22} />
              <h4 style={{ margin: 0 }}>INVALID / UNVERIFIED HASH</h4>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--danger-text)' }}>
              No matching certificate ledger entry found on the official college repository.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
