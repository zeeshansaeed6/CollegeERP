import { useState, useEffect } from 'react';
import api, { downloadPdf } from '../../api/client';
import toast from 'react-hot-toast';
import { User, Mail, Phone, MapPin, Upload, FileText, Download, ShieldCheck, CreditCard } from 'lucide-react';

export default function Profile() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Form State
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [branch, setBranch] = useState('');
  const [year, setYear] = useState('');
  const [profilePic, setProfilePic] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [downloading, setDownloading] = useState(null);

  // Document Upload State
  const [docType, setDocType] = useState('10th Marks Memo');
  const [docFile, setDocFile] = useState(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/student/dashboard');
      const u = res.data.user;
      setData(res.data);
      if (u) {
        setEmail(u.email || '');
        setPhone(u.phone || '');
        setAddress(u.address || '');
        setBranch(u.branch || '');
        setYear(u.year || '');
      }
    } catch {
      toast.error('Failed to load profile details');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const formData = new FormData();
      formData.append('email', email);
      formData.append('phone', phone);
      formData.append('address', address);
      formData.append('branch', branch);
      formData.append('year', year);
      if (profilePic) {
        formData.append('profile_pic', profilePic);
      }

      await api.post('/student/profile/update', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Profile details updated!');
      fetchProfile();
    } catch {
      toast.error('Failed to update profile');
    } finally {
      setUpdating(false);
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!docFile) {
      toast.error('Please select a file to upload');
      return;
    }
    setUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append('doc_type', docType);
      formData.append('doc_file', docFile);

      await api.post('/student/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success(`${docType} uploaded successfully!`);
      setDocFile(null);
      fetchProfile();
    } catch {
      toast.error('Failed to upload document');
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const user = data?.user;
  const myDocs = data?.my_docs || [];

  return (
    <div className="animate-fade-in">
      {/* Official Credentials Download Card */}
      <div className="card mb-4" style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #1e1b4b 100%)', color: 'white', border: 'none' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: 1, opacity: 0.8 }}>Academic Certificates</span>
            <h3 style={{ margin: '4px 0 6px 0', fontSize: '1.4rem' }}>Smart ID Card & Bonafide Certificate</h3>
            <p style={{ margin: 0, opacity: 0.85, fontSize: '0.88rem' }}>
              Generated with instant QR codes and SHA-256 blockchain verification hashes.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button 
              type="button"
              disabled={downloading !== null}
              onClick={async () => {
                setDownloading('idcard');
                try {
                  toast.loading('Generating Smart ID Card PDF...', { id: 'pdf-dl' });
                  await downloadPdf('/download/id-card', `Smart_ID_${user?.roll_number || 'Card'}.pdf`);
                  toast.success('Smart ID Card downloaded!', { id: 'pdf-dl' });
                } catch (err) {
                  toast.error('Failed to download ID card', { id: 'pdf-dl' });
                } finally {
                  setDownloading(null);
                }
              }}
              className="btn btn-outline" 
              style={{ color: 'white', borderColor: 'rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.1)', cursor: 'pointer' }}
            >
              <CreditCard size={16} /> {downloading === 'idcard' ? 'Downloading...' : 'Smart ID Card'}
            </button>
            <button 
              type="button"
              disabled={downloading !== null}
              onClick={async () => {
                setDownloading('bonafide');
                try {
                  toast.loading('Generating Bonafide Certificate PDF...', { id: 'pdf-dl' });
                  await downloadPdf('/download/bonafide', `Bonafide_${user?.roll_number || 'Cert'}.pdf`);
                  toast.success('Bonafide Certificate downloaded!', { id: 'pdf-dl' });
                } catch (err) {
                  toast.error('Failed to download Bonafide Certificate', { id: 'pdf-dl' });
                } finally {
                  setDownloading(null);
                }
              }}
              className="btn" 
              style={{ background: 'white', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer' }}
            >
              <ShieldCheck size={16} /> {downloading === 'bonafide' ? 'Downloading...' : 'Bonafide PDF'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid-2-1">
        {/* Profile Details Edit Form */}
        <div className="card">
          <div className="card-header">
            <h3><User size={18} className="text-primary" /> Edit Personal Information</h3>
          </div>
          <form onSubmit={handleUpdateProfile}>
            <div className="form-row">
              <div className="form-group">
                <label>Roll Number (Permanent ID)</label>
                <input type="text" className="form-control" value={user?.roll_number || ''} disabled style={{ opacity: 0.7 }} />
              </div>
              <div className="form-group">
                <label>Full Student Name</label>
                <input type="text" className="form-control" value={user?.name || ''} disabled style={{ opacity: 0.7 }} />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Registered Email</label>
                <input type="email" className="form-control" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Primary Phone Number</label>
                <input type="tel" className="form-control" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Academic Branch / Degree</label>
                <input type="text" className="form-control" value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="BCA / B.Sc" />
              </div>
              <div className="form-group">
                <label>Academic Year</label>
                <input type="text" className="form-control" value={year} onChange={(e) => setYear(e.target.value)} placeholder="3rd Year" />
              </div>
            </div>

            <div className="form-group">
              <label>Residential Address</label>
              <textarea className="form-control" rows={2} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Permanent home address..." />
            </div>

            <div className="form-group">
              <label>Update Profile Photo</label>
              <input type="file" accept="image/*" className="form-control" onChange={(e) => setProfilePic(e.target.files[0])} />
            </div>

            <button type="submit" className="btn btn-primary" disabled={updating}>
              {updating ? 'Saving Changes...' : 'Save Profile Details'}
            </button>
          </form>
        </div>

        {/* Digital Document Locker */}
        <div>
          <div className="card mb-3">
            <div className="card-header">
              <h3><Upload size={18} className="text-success" /> Upload to DigiLocker</h3>
            </div>
            <form onSubmit={handleUploadDocument}>
              <div className="form-group">
                <label>Document Category</label>
                <select className="form-control" value={docType} onChange={(e) => setDocType(e.target.value)}>
                  <option>10th Marks Memo</option>
                  <option>12th / Inter Memo</option>
                  <option>Aadhaar Card</option>
                  <option>Transfer Certificate</option>
                  <option>Income Certificate</option>
                </select>
              </div>

              <div className="form-group">
                <label>Select Document File (PDF / Image)</label>
                <input type="file" className="form-control" onChange={(e) => setDocFile(e.target.files[0])} required />
              </div>

              <button type="submit" className="btn btn-success btn-block" disabled={uploadingDoc}>
                {uploadingDoc ? 'Uploading...' : '📁 Upload for Verification'}
              </button>
            </form>
          </div>

          {/* Uploaded Documents List */}
          <div className="card">
            <div className="card-header">
              <h3>📁 Uploaded Documents</h3>
            </div>
            {myDocs.length > 0 ? (
              <div style={{ maxHeight: 220, overflowY: 'auto' }}>
                {myDocs.map((doc) => (
                  <div key={doc.id} style={{ background: 'var(--bg-input)', padding: 12, borderRadius: 'var(--radius-sm)', marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ fontSize: '0.88rem' }}>{doc.doc_type}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Uploaded: {doc.upload_date}</div>
                    </div>
                    <span className={`badge ${doc.status === 'Verified' ? 'badge-success' : doc.status === 'Pending' ? 'badge-warning' : 'badge-danger'}`}>
                      {doc.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: 20 }}>
                <p>No documents uploaded yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
