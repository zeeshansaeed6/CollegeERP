import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/client';
import toast from 'react-hot-toast';
import { ShieldCheck, RotateCw, Sparkles, Lock, User } from 'lucide-react';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [captchaInput, setCaptchaInput] = useState('');
  const [captcha, setCaptcha] = useState({ question: '', captcha_token: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      const routes = { admin: '/admin', teacher: '/teacher', parent: '/parent', student: '/student' };
      navigate(routes[user.role] || '/student', { replace: true });
    }
    fetchCaptcha();
  }, [user]);

  const fetchCaptcha = async () => {
    try {
      const res = await api.get('/auth/captcha');
      setCaptcha({
        question: res.data.question,
        captcha_token: res.data.captcha_token || res.data.answer
      });
    } catch {
      // Fallback captcha
      const a = Math.floor(Math.random() * 10) + 1;
      const b = Math.floor(Math.random() * 10) + 1;
      setCaptcha({ question: `${a} + ${b} = ?`, captcha_token: String(a + b) });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!captchaInput.trim()) {
      toast.error('Please solve the math challenge');
      return;
    }
    setLoading(true);
    try {
      const userData = await login(userId, password, captchaInput, captcha.captcha_token);
      toast.success(`Welcome back, ${userData.name}!`);
      const routes = { admin: '/admin', teacher: '/teacher', parent: '/parent', student: '/student' };
      navigate(routes[userData.role] || '/student');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed. Please check your credentials.');
      fetchCaptcha();
      setCaptchaInput('');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="login-page">
      {/* Left Branding Panel: College Logo / Image */}
      <div className="login-left">
        <div style={{
          width: '90%',
          maxWidth: '580px',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 2,
          padding: '28px',
          background: 'rgba(255, 255, 255, 0.95)',
          borderRadius: '28px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.5)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          backdropFilter: 'blur(20px)',
          transition: 'transform 0.3s ease'
        }}>
          <img 
            src="/static/images/logo.png" 
            alt="New Science College Logo" 
            onError={(e) => { e.target.src = '/logo.png'; }}
            style={{ 
              width: '100%',
              height: 'auto',
              maxHeight: '70vh', 
              objectFit: 'contain',
              display: 'block'
            }}
          />
        </div>
        <div style={{ position: 'absolute', bottom: 25, left: 0, right: 0, textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: '0.88rem', fontWeight: 600, letterSpacing: '0.5px' }}>
          New Science Degree College — ERP Portal
        </div>
      </div>

      {/* Right Login Form */}
      <div className="login-right">
        <div className="login-card">
          {/* Card Header with mini logo */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 20 }}>
            <img 
              src="/static/images/logo.png" 
              alt="NSDC" 
              onError={(e) => { e.target.src = '/logo.png'; }}
              style={{ height: 48, width: 'auto', marginBottom: 12 }}
            />
            <h2>NSDC Portal</h2>
            <p className="subtitle" style={{ marginBottom: 0 }}>Sign in to access your campus dashboard</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <User size={15} color="var(--primary)" />
                User ID / Roll No
              </label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 123456 or teacher_id"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                <label style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Lock size={15} color="var(--primary)" />
                  Password
                </label>
                <button 
                  type="button" 
                  onClick={() => navigate('/forgot-password')} 
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.82rem', cursor: 'pointer', fontWeight: 600 }}
                >
                  Forgot Password?
                </button>
              </div>
              <input
                type="password"
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                <label style={{ margin: 0 }}>Solve Math Challenge</label>
                <button 
                  type="button" 
                  onClick={fetchCaptcha} 
                  title="Reload Math Challenge"
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.78rem' }}
                >
                  <RotateCw size={12} /> Refresh
                </button>
              </div>
              <div className="captcha-box">
                <div className="captcha-question">{captcha.question}</div>
                <input
                  type="number"
                  className="form-control"
                  placeholder="?"
                  value={captchaInput}
                  onChange={(e) => setCaptchaInput(e.target.value)}
                  required
                  style={{ flex: 1, textAlign: 'center', fontWeight: 'bold', fontSize: '1.1rem', marginBottom: 0 }}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading} style={{ marginTop: 12 }}>
              {loading ? 'Authenticating...' : 'Sign In to Campus ERP'}
            </button>
          </form>

          <div className="parent-hint">
            <strong>Parent Portal:</strong> Prefix with 'P' + Student Roll (e.g. <code>P123456</code>)<br />
            Default Password: <em>parent123</em>
          </div>

          <div style={{ marginTop: 20, textAlign: 'center', borderTop: `1px solid var(--border)`, paddingTop: 16 }}>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 10 }}>Employer or Academic Verification?</p>
            <button className="btn btn-outline btn-block" onClick={() => navigate('/verify')}>
              <ShieldCheck size={18} color="var(--success)" /> Verify Student Certificate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
