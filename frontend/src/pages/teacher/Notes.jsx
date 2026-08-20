import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Upload, BookOpen, Trash2, FileText } from 'lucide-react';

export default function TeacherNotes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchNotes();
  }, []);

  const fetchNotes = async () => {
    try {
      const res = await api.get('/teacher/dashboard');
      setNotes(res.data.my_notes || []);
    } catch {
      toast.error('Failed to load study materials');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error('Please select a file to upload');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('file', file);

      await api.post('/teacher/notes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Study note uploaded and made available to students!');
      setTitle('');
      setFile(null);
      fetchNotes();
    } catch {
      toast.error('Failed to upload note');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Course Study Materials & Notes</h2>
          <p>Upload lecture summaries, syllabus PDFs, and practice questions for your enrolled students</p>
        </div>
      </div>

      <div className="grid-2-1">
        {/* Notes Upload Form */}
        <div className="card">
          <div className="card-header">
            <h3><Upload size={18} className="text-primary" /> Upload New Material</h3>
          </div>
          <form onSubmit={handleUpload}>
            <div className="form-group">
              <label>Material Title / Chapter Name</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Ex: Unit 3: Neural Networks & Deep Learning"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required 
              />
            </div>

            <div className="form-group">
              <label>Select Document (PDF / DOCX / PPTX)</label>
              <input 
                type="file" 
                className="form-control"
                onChange={(e) => setFile(e.target.files[0])}
                required 
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={uploading}>
              {uploading ? 'Uploading Material...' : '📁 Publish to Student Portal'}
            </button>
          </form>
        </div>

        {/* Existing Notes List */}
        <div className="card">
          <div className="card-header">
            <h3><BookOpen size={18} className="text-success" /> Uploaded Repository</h3>
          </div>
          {notes.length > 0 ? (
            <div style={{ maxHeight: 320, overflowY: 'auto' }}>
              {notes.map((n) => (
                <div key={n.id} style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 'var(--radius-sm)', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <FileText size={18} color="var(--primary)" />
                    <div>
                      <strong style={{ fontSize: '0.88rem' }}>{n.title}</strong>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>{n.uploaded_date}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No materials uploaded yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
