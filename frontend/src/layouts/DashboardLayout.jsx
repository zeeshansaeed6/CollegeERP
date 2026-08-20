import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Moon, Sun, Menu, X, LogOut, LayoutDashboard, Calendar, 
  MessageSquare, GraduationCap, Users, UserCheck, CreditCard, 
  FileText, CalendarDays, Briefcase, Bell, Folder, BookOpen, 
  HelpCircle, Award, Sparkles, ShoppingCart, User, Search,
  ArrowRight, ShieldCheck, Download, Calculator
} from 'lucide-react';

const STUDENT_NAV = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/student', category: 'Overview' },
  { key: 'timetable', icon: Calendar, label: 'Timetable', path: '/timetable', category: 'Academics' },
  { key: 'messages', icon: MessageSquare, label: 'Ask Faculty', path: '/messages', category: 'Communication' },
  { key: 'events', icon: CalendarDays, label: 'Events', path: '/student/events', category: 'Campus' },
  { key: 'academics', icon: GraduationCap, label: 'Academics & CGPA', path: '/student/academics', category: 'Academics' },
  { key: 'placements', icon: Briefcase, label: 'Placements', path: '/student/placements', category: 'Career' },
  { key: 'fees', icon: CreditCard, label: 'Fee Payment', path: '/student/fees', category: 'Finance' },
  { key: 'quiz', icon: Sparkles, label: 'Take Quiz', path: '/student/quiz', category: 'Gamification' },
  { key: 'store', icon: ShoppingCart, label: 'XP Store', path: '/student/store', category: 'Gamification' },
  { key: 'profile', icon: User, label: 'My Profile & Digital Locker', path: '/student/profile', category: 'Account' },
];

const ADMIN_NAV = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/admin', category: 'Overview' },
  { key: 'timetable', icon: Calendar, label: 'Timetable', path: '/timetable', category: 'Management' },
  { key: 'messages', icon: MessageSquare, label: 'Q&A Forum', path: '/messages', category: 'Communication' },
  { key: 'students', icon: GraduationCap, label: 'Students Directory', path: '/admin/students', category: 'Records' },
  { key: 'teachers', icon: Users, label: 'Faculty Directory', path: '/admin/teachers', category: 'Records' },
  { key: 'attendance', icon: UserCheck, label: 'Face Attendance', path: '/admin/attendance', category: 'Attendance' },
  { key: 'fees', icon: CreditCard, label: 'Fee Reports', path: '/admin/fees', category: 'Finance' },
  { key: 'leaves', icon: FileText, label: 'Leaves Approval', path: '/admin/leaves', category: 'Management' },
  { key: 'events', icon: CalendarDays, label: 'Events', path: '/admin/events', category: 'Campus' },
  { key: 'placements', icon: Briefcase, label: 'Placements', path: '/admin/placements', category: 'Career' },
  { key: 'notices', icon: Bell, label: 'Notices Board', path: '/admin/notices', category: 'Communication' },
  { key: 'documents', icon: Folder, label: 'Documents Verification', path: '/admin/documents', category: 'Records' },
];

const TEACHER_NAV = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/teacher', category: 'Overview' },
  { key: 'timetable', icon: Calendar, label: 'My Timetable', path: '/timetable', category: 'Schedule' },
  { key: 'messages', icon: MessageSquare, label: 'Student Doubts', path: '/messages', category: 'Communication' },
  { key: 'notes', icon: BookOpen, label: 'Study Notes & Materials', path: '/teacher/notes', category: 'Teaching' },
  { key: 'quiz', icon: HelpCircle, label: 'Quiz Question Bank', path: '/teacher/quiz', category: 'Assessment' },
  { key: 'marks', icon: Award, label: 'Semester Marks Entry', path: '/teacher/marks', category: 'Assessment' },
  { key: 'exam', icon: FileText, label: 'AI Exam Generator', path: '/teacher/exam', category: 'Teaching' },
];

const PARENT_NAV = [
  { key: 'dashboard', icon: LayoutDashboard, label: 'Dashboard', path: '/parent', category: 'Overview' },
];

function getNav(role) {
  switch (role) {
    case 'admin': return ADMIN_NAV;
    case 'teacher': return TEACHER_NAV;
    case 'parent': return PARENT_NAV;
    default: return STUDENT_NAV;
  }
}

function getRoleLabel(role) {
  switch (role) {
    case 'admin': return 'Administrator';
    case 'teacher': return 'Faculty Portal';
    case 'parent': return 'Parent Portal';
    default: return 'Student Portal';
  }
}

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Command Palette State
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }, [dark]);

  // Global Ctrl + K / Cmd + K listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape' && paletteOpen) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paletteOpen]);

  useEffect(() => {
    if (paletteOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 50);
    } else {
      setSearchQuery('');
    }
  }, [paletteOpen]);

  const nav = getNav(user?.role);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const profilePic = user?.profile_pic && user.profile_pic !== 'default.png'
    ? `/static/profiles/${user.profile_pic}`
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.name || 'U')}&background=4f46e5&color=fff&size=128&bold=true`;

  const todayStr = new Intl.DateTimeFormat('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  }).format(new Date());

  // Filter command palette options
  const filteredNav = nav.filter(item => 
    item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="app-layout">
      {/* Mobile overlay */}
      <div 
        className={`overlay ${sidebarOpen ? 'open' : ''}`} 
        onClick={() => setSidebarOpen(false)} 
      />

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">
            <GraduationCap size={22} color="#ffffff" />
          </div>
          <div>
            <div className="sidebar-brand-text">NSDC CAMPUS</div>
            <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>
              {getRoleLabel(user?.role)}
            </div>
          </div>
        </div>

        <ul className="sidebar-nav">
          {nav.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <li key={item.key}>
                <button
                  className={`sidebar-link ${isActive ? 'active' : ''}`}
                  onClick={() => { navigate(item.path); setSidebarOpen(false); }}
                >
                  <Icon size={19} />
                  <span>{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="sidebar-footer">
          <button className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        <header className="page-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <button 
                className="mobile-menu-btn" 
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation menu"
              >
                <Menu size={22} />
              </button>
              <div>
                <h1>Welcome, {user?.name?.split(' ')[0] || 'User'} 👋</h1>
                <p>Today is {todayStr} • Here is your latest campus overview</p>
              </div>
            </div>
          </div>

          <div className="header-actions">
            {/* Quick Search / Command Palette Trigger */}
            <button 
              className="btn btn-outline btn-sm" 
              onClick={() => setPaletteOpen(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', borderRadius: '9999px', fontSize: '0.82rem' }}
              title="Search Portal (Ctrl + K)"
            >
              <Search size={15} color="var(--primary)" />
              <span>Search...</span>
              <kbd style={{ 
                background: 'var(--bg-input)', 
                border: '1px solid var(--border)', 
                borderRadius: '4px', 
                padding: '1px 6px', 
                fontSize: '0.72rem',
                fontFamily: 'monospace',
                color: 'var(--text-muted)'
              }}>Ctrl K</kbd>
            </button>

            <button 
              className="theme-toggle" 
              onClick={toggleTheme} 
              title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              aria-label="Toggle Theme"
            >
              {dark ? <Sun size={20} color="#fbbf24" /> : <Moon size={20} color="#4f46e5" />}
            </button>

            <div className="user-pill">
              <div className="user-pill-avatar-wrap">
                <img src={profilePic} alt="avatar" className="user-pill-avatar" />
                <span className="online-beacon" title="Online" />
              </div>
              <div>
                <div className="user-pill-name">{user?.name || 'User'}</div>
                <div className="user-pill-role">
                  {user?.role === 'student' ? `Roll: ${user?.user_id}` : getRoleLabel(user?.role)}
                </div>
              </div>
            </div>
          </div>
        </header>

        {children}
      </main>

      {/* Global Command Palette (Ctrl + K) Modal */}
      {paletteOpen && (
        <div className="modal-backdrop" onClick={() => setPaletteOpen(false)} style={{ alignItems: 'flex-start', paddingTop: '10vh' }}>
          <div 
            className="modal-content" 
            onClick={(e) => e.stopPropagation()} 
            style={{ maxWidth: 580, padding: 0, overflow: 'hidden', borderRadius: '20px' }}
          >
            {/* Search Input Bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
              <Search size={20} color="var(--primary)" />
              <input 
                ref={searchInputRef}
                type="text" 
                placeholder="Type a command or jump to page... (e.g. Fees, Attendance, Quiz)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ 
                  border: 'none', 
                  outline: 'none', 
                  width: '100%', 
                  background: 'transparent', 
                  fontSize: '1rem', 
                  color: 'var(--text-primary)',
                  fontWeight: 500
                }}
              />
              <button 
                onClick={() => setPaletteOpen(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <kbd style={{ fontSize: '0.75rem', background: 'var(--bg-input)', padding: '3px 8px', borderRadius: '4px', border: '1px solid var(--border)' }}>ESC</kbd>
              </button>
            </div>

            {/* Search Results List */}
            <div style={{ maxHeight: 360, overflowY: 'auto', padding: '12px' }}>
              {filteredNav.length > 0 ? (
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', padding: '6px 12px' }}>
                    Navigation Pages ({filteredNav.length})
                  </div>
                  {filteredNav.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div 
                        key={item.key}
                        onClick={() => {
                          navigate(item.path);
                          setPaletteOpen(false);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 16px',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          marginBottom: '4px'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-input)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 34, height: 34, borderRadius: '8px', background: 'rgba(79, 70, 229, 0.1)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Icon size={18} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-primary)' }}>{item.label}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.category || 'Navigation'} • {item.path}</div>
                          </div>
                        </div>
                        <ArrowRight size={16} color="var(--text-muted)" />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '30px 20px', color: 'var(--text-muted)' }}>
                  <Search size={32} style={{ opacity: 0.3, marginBottom: 8 }} />
                  <p style={{ margin: 0, fontSize: '0.9rem' }}>No pages or commands matching "{searchQuery}"</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
