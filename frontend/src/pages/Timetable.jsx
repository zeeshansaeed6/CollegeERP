import { useState, useEffect } from 'react';
import api from '../api/client';
import toast from 'react-hot-toast';
import { Calendar, Clock, MapPin, User, Plus, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function Timetable() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState('Monday');
  const [branch, setBranch] = useState('BCA');
  const [year, setYear] = useState('3rd Year');

  // Admin Add Schedule Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState('Monday');
  const [startTime, setStartTime] = useState('09:00 AM');
  const [endTime, setEndTime] = useState('10:00 AM');
  const [subject, setSubject] = useState('');
  const [teacherName, setTeacherName] = useState('');
  const [room, setRoom] = useState('Room 304');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchTimetable();
  }, [branch, year]);

  const fetchTimetable = async () => {
    try {
      const res = await api.get(`/timetable?branch=${branch}&year=${year}`);
      setSchedules(res.data.schedules || []);
    } catch {
      toast.error('Failed to load class schedule');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSchedule = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      await api.post('/admin/timetable/add', {
        branch,
        year,
        day_of_week: dayOfWeek,
        start_time: startTime,
        end_time: endTime,
        subject,
        teacher_name: teacherName,
        room
      });
      toast.success('Lecture session added to timetable!');
      setShowAddModal(false);
      setSubject('');
      setTeacherName('');
      fetchTimetable();
    } catch {
      toast.error('Failed to add schedule entry');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!window.confirm('Delete this class session from the schedule?')) return;
    try {
      await api.delete(`/admin/timetable/${id}`);
      toast.success('Session removed');
      fetchTimetable();
    } catch {
      toast.error('Failed to remove entry');
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const daySchedules = schedules.filter(s => s.day_of_week === selectedDay);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Weekly Class Timetable & Schedule</h2>
          <p>Lecture timings, assigned faculty instructors, and classroom allocations</p>
        </div>
        {user?.role === 'admin' && (
          <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
            <Plus size={16} /> Add Class Period
          </button>
        )}
      </div>

      {/* Branch & Year Selector */}
      <div className="card mb-4" style={{ padding: '16px 24px' }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Degree Branch:</span>
            <select 
              className="form-control" 
              value={branch} 
              onChange={(e) => setBranch(e.target.value)}
              style={{ width: 140, margin: 0, padding: '8px 12px' }}
            >
              <option>BCA</option>
              <option>B.Sc Computer Science</option>
              <option>B.Com</option>
              <option>BBA</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>Year:</span>
            <select 
              className="form-control" 
              value={year} 
              onChange={(e) => setYear(e.target.value)}
              style={{ width: 130, margin: 0, padding: '8px 12px' }}
            >
              <option>1st Year</option>
              <option>2nd Year</option>
              <option>3rd Year</option>
            </select>
          </div>
        </div>
      </div>

      {/* Days Tabs */}
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 20, paddingBottom: 6 }}>
        {DAYS.map((d) => (
          <button
            key={d}
            type="button"
            className={`btn ${selectedDay === d ? 'btn-primary' : 'btn-outline'}`}
            style={{ padding: '10px 20px', borderRadius: 'var(--radius-md)', fontWeight: 700 }}
            onClick={() => setSelectedDay(d)}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Daily Periods Grid */}
      {daySchedules.length > 0 ? (
        <div className="grid-auto">
          {daySchedules.map((item) => (
            <div key={item.id} className="card" style={{ borderLeft: '5px solid var(--primary)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="badge badge-primary" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={12} /> {item.start_time} - {item.end_time}
                  </span>
                  <span className="badge badge-info" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={12} /> {item.room}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.25rem', margin: '8px 0 10px 0' }}>{item.subject}</h3>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  <User size={16} color="var(--primary)" />
                  <span><strong>Faculty:</strong> {item.teacher_name}</span>
                </div>
              </div>

              {user?.role === 'admin' && (
                <div style={{ marginTop: 16, textAlign: 'right' }}>
                  <button className="btn btn-danger btn-sm" onClick={() => handleDeleteEntry(item.id)}>
                    Remove Session
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <p>No class sessions scheduled for {selectedDay}.</p>
          </div>
        </div>
      )}

      {/* Add Schedule Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowAddModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3>Add Class Timetable Period</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleAddSchedule}>
              <div className="form-row">
                <div className="form-group">
                  <label>Day of the Week</label>
                  <select className="form-control" value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)}>
                    {DAYS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Room / Lab Allocation</label>
                  <input type="text" className="form-control" value={room} onChange={(e) => setRoom(e.target.value)} placeholder="Room 304 / Lab 1" required />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Start Time</label>
                  <input type="text" className="form-control" value={startTime} onChange={(e) => setStartTime(e.target.value)} placeholder="09:00 AM" required />
                </div>
                <div className="form-group">
                  <label>End Time</label>
                  <input type="text" className="form-control" value={endTime} onChange={(e) => setEndTime(e.target.value)} placeholder="10:00 AM" required />
                </div>
              </div>

              <div className="form-group">
                <label>Subject / Lecture Title</label>
                <input type="text" className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Ex: Advanced Java" required />
              </div>

              <div className="form-group">
                <label>Assigned Faculty Instructor</label>
                <input type="text" className="form-control" value={teacherName} onChange={(e) => setTeacherName(e.target.value)} placeholder="Ex: Dr. Ramesh Kumar" required />
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2" disabled={adding}>
                {adding ? 'Saving Schedule...' : 'Save Class Period'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
