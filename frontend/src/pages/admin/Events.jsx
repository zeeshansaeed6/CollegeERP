import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Calendar, Plus, Users, MapPin, Clock, X } from 'lucide-react';

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRegModal, setShowRegModal] = useState(false);
  const [selectedEventRegs, setSelectedEventRegs] = useState([]);
  const [selectedEventTitle, setSelectedEventTitle] = useState('');

  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [venue, setVenue] = useState('');
  const [seats, setSeats] = useState('100');

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const res = await api.get('/admin/dashboard');
      setEvents(res.data.events || []);
    } catch {
      toast.error('Failed to load campus events');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/events/create', { title, description, date, time, venue, seats });
      toast.success('Event published successfully!');
      setShowAddModal(false);
      resetForm();
      fetchEvents();
    } catch {
      toast.error('Failed to create event');
    }
  };

  const handleViewRegistrations = async (eventId, evTitle) => {
    setSelectedEventTitle(evTitle);
    try {
      const res = await api.get(`/admin/events/${eventId}/registrations`);
      setSelectedEventRegs(res.data.registrations || []);
      setShowRegModal(true);
    } catch {
      toast.error('Failed to load registrations');
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDate('');
    setTime('');
    setVenue('');
    setSeats('100');
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Campus Events Management</h2>
          <p>Schedule workshops, hackathons, and monitor student seat registrations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> Create Campus Event
        </button>
      </div>

      <div className="grid-auto">
        {events.map((ev) => (
          <div key={ev.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <h3 style={{ fontSize: '1.2rem', margin: 0 }}>{ev.title}</h3>
                <span className="badge badge-primary">{ev.available_seats} / {ev.total_seats} Seats</span>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: 18 }}>
                {ev.description}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calendar size={14} color="var(--primary)" /> <strong>Date:</strong> {ev.date}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={14} color="var(--primary)" /> <strong>Time:</strong> {ev.time}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MapPin size={14} color="var(--primary)" /> <strong>Venue:</strong> {ev.venue}
                </div>
              </div>
            </div>

            <button 
              className="btn btn-outline btn-block" 
              onClick={() => handleViewRegistrations(ev.id, ev.title)}
            >
              <Users size={16} /> View Registrations
            </button>
          </div>
        ))}
      </div>

      {/* Add Event Modal */}
      {showAddModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowAddModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3>Create New Campus Event</h3>
              <button className="modal-close" onClick={() => setShowAddModal(false)}><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateEvent}>
              <div className="form-group">
                <label>Event Title</label>
                <input type="text" className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: AI Innovation Hackathon" required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea className="form-control" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Event summary, criteria, and perks..." required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Event Date</label>
                  <input type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Time</label>
                  <input type="text" className="form-control" value={time} onChange={(e) => setTime(e.target.value)} placeholder="10:00 AM - 4:00 PM" required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Venue Location</label>
                  <input type="text" className="form-control" value={venue} onChange={(e) => setVenue(e.target.value)} placeholder="Seminar Hall A" required />
                </div>
                <div className="form-group">
                  <label>Total Available Seats</label>
                  <input type="number" className="form-control" value={seats} onChange={(e) => setSeats(e.target.value)} required />
                </div>
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2">
                Publish Event
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Registrations Modal */}
      {showRegModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowRegModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3>Registered Students: {selectedEventTitle}</h3>
              <button className="modal-close" onClick={() => setShowRegModal(false)}><X size={18} /></button>
            </div>
            {selectedEventRegs.length > 0 ? (
              <div className="table-container" style={{ maxHeight: 350, overflowY: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Roll Number</th>
                      <th>Student Name</th>
                      <th>Registered On</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedEventRegs.map((r, idx) => (
                      <tr key={idx}>
                        <td><code>{r.student_roll}</code></td>
                        <td><strong>{r.name || 'Student'}</strong></td>
                        <td className="text-muted">{r.registered_at}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 20 }}>
                <p>No student registrations recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
