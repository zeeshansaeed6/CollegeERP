import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Calendar, MapPin, Users, CheckCircle, Clock } from 'lucide-react';

export default function Events() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(null);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await api.get('/student/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load events');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (eventId) => {
    setRegistering(eventId);
    try {
      const res = await api.post(`/student/events/register/${eventId}`);
      toast.success(res.data.message || 'Registered! +30 XP Earned');
      fetchEvents();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setRegistering(null);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const events = data?.events || [];
  const myRegistrations = data?.my_registrations || [];

  return (
    <div className="animate-fade-in">
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h2>Campus Events & Workshops</h2>
          <p>Register for hackathons, seminars, and sports meets to earn XP!</p>
        </div>
      </div>

      {events.length > 0 ? (
        <div className="grid-auto">
          {events.map((ev) => {
            const isRegistered = myRegistrations.includes(ev.id);
            const isFull = ev.available_seats <= 0;

            return (
              <div key={ev.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <h3 style={{ fontSize: '1.2rem', margin: 0 }}>{ev.title}</h3>
                    <span className={`badge ${isRegistered ? 'badge-success' : isFull ? 'badge-danger' : 'badge-primary'}`}>
                      {isRegistered ? 'Registered' : isFull ? 'House Full' : `${ev.available_seats} Seats Left`}
                    </span>
                  </div>

                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 20 }}>
                    {ev.description}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 24 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Calendar size={16} color="var(--primary)" /> 
                      <strong>Date:</strong> {ev.date}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={16} color="var(--primary)" /> 
                      <strong>Time:</strong> {ev.time || '10:00 AM'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <MapPin size={16} color="var(--primary)" /> 
                      <strong>Venue:</strong> {ev.venue}
                    </div>
                  </div>
                </div>

                <div>
                  {isRegistered ? (
                    <button className="btn btn-outline btn-block" disabled style={{ color: 'var(--success)', borderColor: 'var(--success)' }}>
                      <CheckCircle size={16} /> Ticket Confirmed (+30 XP)
                    </button>
                  ) : (
                    <button 
                      className="btn btn-primary btn-block"
                      disabled={isFull || registering === ev.id}
                      onClick={() => handleRegister(ev.id)}
                    >
                      {registering === ev.id ? 'Registering...' : isFull ? 'Sold Out' : '⚡ Register Now (+30 XP)'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card">
          <div className="empty-state">
            <p>No upcoming events at this moment.</p>
          </div>
        </div>
      )}
    </div>
  );
}
