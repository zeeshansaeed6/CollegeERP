import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import toast from 'react-hot-toast';
import { KeyRound, Mail, ArrowLeft, CheckCircle, ShieldAlert } from 'lucide-react';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1 = Request OTP, 2 = Enter OTP & New Password
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/request-otp', {
        user_id: userId,
        email
      });
      toast.success(res.data.message || 'OTP sent to your email!');
      setStep(2);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send OTP. Check Roll No and Email.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        user_id: userId,
        otp,
        new_password: newPassword
      });
      toast.success(res.data.message || 'Password reset successfully!');
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-body)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card animate-scale-in" style={{ width: '100%', maxWidth: 440, padding: 36 }}>
        <button className="btn btn-outline btn-sm mb-3" onClick={() => navigate('/login')}>
          <ArrowLeft size={14} /> Back to Login
        </button>

        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ width: 56, height: 56, background: 'var(--primary)', color: 'white', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
            <KeyRound size={28} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Account Recovery</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            {step === 1 ? 'Verify your identity to receive a 6-digit OTP code on your registered email.' : `Enter the verification code sent to ${email}`}
          </p>
        </div>

        {step === 1 ? (
          <form onSubmit={handleRequestOtp}>
            <div className="form-group">
              <label>Roll Number / Faculty ID</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Ex: 2602"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required 
              />
            </div>

            <div className="form-group">
              <label>Registered Email Address</label>
              <input 
                type="email" 
                className="form-control" 
                placeholder="student@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>
              {loading ? 'Sending Verification OTP...' : '📧 Send OTP to Email'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword}>
            <div className="form-group">
              <label>6-Digit OTP Code</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="••••••"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                style={{ textAlign: 'center', letterSpacing: 6, fontSize: '1.4rem', fontWeight: 800 }}
                required 
              />
            </div>

            <div className="form-group">
              <label>New Password</label>
              <input 
                type="password" 
                className="form-control" 
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required 
              />
            </div>

            <div className="form-group">
              <label>Confirm New Password</label>
              <input 
                type="password" 
                className="form-control" 
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required 
              />
            </div>

            <button type="submit" className="btn btn-success btn-block btn-lg" disabled={loading}>
              {loading ? 'Committing Changes...' : '🔒 Reset Password & Log In'}
            </button>

            <div style={{ textAlign: 'center', marginTop: 14 }}>
              <button 
                type="button" 
                className="btn btn-outline btn-sm"
                onClick={() => setStep(1)}
              >
                Resend OTP / Change Email
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
