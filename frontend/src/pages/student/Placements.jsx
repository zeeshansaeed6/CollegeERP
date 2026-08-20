import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { Briefcase, Building2, IndianRupee, Calendar, CheckCircle, AlertTriangle } from 'lucide-react';

export default function Placements() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(null);

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await api.get('/student/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load placement opportunities');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (jobId) => {
    setApplying(jobId);
    try {
      const res = await api.post(`/student/jobs/apply/${jobId}`);
      toast.success(res.data.message || 'Applied! +50 XP Earned');
      fetchJobs();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit application');
    } finally {
      setApplying(null);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const jobs = data?.jobs || [];
  const myApplications = data?.my_applications || [];
  const attendance = data?.attendance || 0;
  const isEligible = attendance >= 75;

  return (
    <div className="animate-fade-in">
      {/* Eligibility Indicator */}
      <div 
        className="card mb-3" 
        style={{ 
          background: isEligible ? 'var(--success-bg)' : 'var(--danger-bg)', 
          borderColor: isEligible ? 'var(--success)' : 'var(--danger)',
          display: 'flex',
          alignItems: 'center',
          gap: 16
        }}
      >
        <div style={{ color: isEligible ? 'var(--success-text)' : 'var(--danger-text)' }}>
          {isEligible ? <CheckCircle size={28} /> : <AlertTriangle size={28} />}
        </div>
        <div>
          <h4 style={{ margin: '0 0 2px 0', color: isEligible ? 'var(--success-text)' : 'var(--danger-text)' }}>
            Placement Drive Eligibility: {isEligible ? 'ELIGIBLE' : 'NOT ELIGIBLE'}
          </h4>
          <p style={{ margin: 0, fontSize: '0.85rem', color: isEligible ? 'var(--success-text)' : 'var(--danger-text)' }}>
            {isEligible 
              ? `Your current attendance is ${attendance}%. You meet the mandatory 75% college criterion.` 
              : `Your current attendance is ${attendance}%. Minimum 75% attendance is required to apply for campus drives.`}
          </p>
        </div>
      </div>

      <div className="page-header" style={{ marginBottom: 24 }}>
        <div>
          <h2>Campus Placement Cell</h2>
          <p>Active hiring drives and corporate internship opportunities</p>
        </div>
      </div>

      {jobs.length > 0 ? (
        <div className="grid-auto">
          {jobs.map((job) => {
            const hasApplied = myApplications.includes(job.id);

            return (
              <div key={job.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <div>
                      <span className="badge badge-primary" style={{ marginBottom: 6 }}>
                        <Building2 size={12} /> {job.company}
                      </span>
                      <h3 style={{ fontSize: '1.25rem', margin: 0 }}>{job.title}</h3>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--success)' }}>
                        {job.package}
                      </span>
                    </div>
                  </div>

                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 20 }}>
                    {job.description}
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 20 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Calendar size={14} color="var(--primary)" /> 
                      <strong>Application Deadline:</strong> {job.deadline}
                    </div>
                  </div>
                </div>

                <div>
                  {hasApplied ? (
                    <button className="btn btn-outline btn-block" disabled style={{ color: 'var(--success)', borderColor: 'var(--success)' }}>
                      <CheckCircle size={16} /> Application Submitted
                    </button>
                  ) : (
                    <button 
                      className="btn btn-primary btn-block"
                      disabled={!isEligible || applying === job.id}
                      onClick={() => handleApply(job.id)}
                    >
                      {applying === job.id ? 'Submitting...' : !isEligible ? 'Ineligible (Low Attendance)' : '🚀 Apply Now (+50 XP)'}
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
            <p>No active placement listings at this moment.</p>
          </div>
        </div>
      )}
    </div>
  );
}
