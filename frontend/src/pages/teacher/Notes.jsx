import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Upload, BookOpen, Trash2, FileText, Plus, X, FolderCheck } from 'lucide-react';

export default function TeacherNotes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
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
      setShowUploadModal(false);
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
      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h2>Course Study Materials & Notes</h2>
          <p>Upload lecture summaries, syllabus PDFs, and practice materials for your students</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowUploadModal(true)}>
          <Plus size={16} /> Upload Study Material
        </button>
      </div>

      {/* Uploaded Materials Grid / List */}
      <div className="card">
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3><BookOpen size={18} className="text-primary" style={{ display: 'inline', marginRight: 8 }} /> Uploaded Material Repository</h3>
          <span className="badge badge-success">{notes.length} Files Published</span>
        </div>
        {notes.length > 0 ? (
          <div className="grid-auto" style={{ gap: 16 }}>
            {notes.map((n) => (
              <div key={n.id} className="card" style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ width: 44, height: 44, borderRadius: 'var(--radius-md)', background: 'rgba(99, 102, 241, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <FileText size={22} color="var(--primary)" />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '1rem', margin: '0 0 4px 0' }}>{n.title}</h4>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>Uploaded: {n.uploaded_date}</span>
                  </div>
                </div>
                <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-primary">Active for Students</span>
                  <a href={`/static/uploads/${n.filename}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
                    View File
                  </a>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No study materials uploaded yet. Click "+ Upload Study Material" above to publish notes!</p>
          </div>
        )}
      </div>

      {/* Upload Material Popup Modal */}
      {showUploadModal && (
        <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) setShowUploadModal(false); }}>
          <div className="modal-content animate-scale-in">
            <div className="modal-header">
              <h3><Upload size={20} className="text-primary" style={{ display: 'inline', marginRight: 8 }} /> Upload Course Study Material</h3>
              <button className="modal-close" onClick={() => setShowUploadModal(false)}><X size={18} /></button>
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
                  autoFocus
                />
              </div>

              <div className="form-group">
                <label>Select Document File (PDF / PPT / DOCX)</label>
                <input 
                  type="file" 
                  className="form-control"
                  onChange={(e) => setFile(e.target.files[0])}
                  required 
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block btn-lg mt-2" disabled={uploading}>
                {uploading ? 'Uploading & Publishing...' : '📁 Publish to Student Portal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
