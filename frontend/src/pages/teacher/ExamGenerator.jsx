import { useState, useEffect } from 'react';
import api from '../../api/client';
import toast from 'react-hot-toast';
import { 
  FileText, Sliders, Plus, Download, Sparkles, 
  UploadCloud, CheckCircle, BookOpen, Layers, HelpCircle, ArrowRight 
} from 'lucide-react';

function getMarksBreakdown(totalMarks) {
  const m = Math.max(10, parseInt(totalMarks) || 50);
  let targetA = Math.max(2, Math.floor(m * 0.25));
  if (targetA % 2 !== 0) targetA += 1;
  
  let bestA = 0;
  let bestB = 0;
  let minDiff = Infinity;
  
  for (let b = Math.floor(m / 5); b >= 0; b--) {
    const rem = m - (b * 5);
    if (rem >= 0 && rem % 2 === 0) {
      const a = rem / 2;
      const diff = Math.abs((a * 2) - targetA);
      if (diff < minDiff) {
        minDiff = diff;
        bestA = a;
        bestB = b;
      }
    }
  }
  if (bestA === 0 && bestB === 0) {
    bestB = Math.max(1, Math.floor(m / 5));
    bestA = Math.max(0, Math.floor((m - bestB * 5) / 2));
  }
  return { secA: bestA, secB: bestB, marksA: bestA * 2, marksB: bestB * 5 };
}

export default function ExamGenerator() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Active Tab: 'ai_pdf' | 'bank' | 'manual_add'
  const [activeTab, setActiveTab] = useState('ai_pdf');

  // AI PDF Exam Generator State
  const [pdfFile, setPdfFile] = useState(null);
  const [examTitle, setExamTitle] = useState('Semester End Examination — 2026');
  const [aiTotalMarks, setAiTotalMarks] = useState('50');
  const [aiDifficulty, setAiDifficulty] = useState('Medium');
  const [aiDuration, setAiDuration] = useState('3 Hours (03:00 Hrs)');
  const [saveToBank, setSaveToBank] = useState(true);
  const [analyzingPdf, setAnalyzingPdf] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [extractedQuestions, setExtractedQuestions] = useState(null);

  // Add Manual Question to Bank State
  const [questionText, setQuestionText] = useState('');
  const [difficulty, setDifficulty] = useState('Easy');
  const [marks, setMarks] = useState('2');
  const [addingQ, setAddingQ] = useState(false);

  // Generate Paper from Bank State
  const [totalMarks, setTotalMarks] = useState('50');
  const [easyPct, setEasyPct] = useState(40);
  const [medPct, setMedPct] = useState(40);
  const [hardPct, setHardPct] = useState(20);

  useEffect(() => {
    fetchSubject();
  }, []);

  const fetchSubject = async () => {
    try {
      const res = await api.get('/teacher/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load department info');
    } finally {
      setLoading(false);
    }
  };

  // AI Extract & Preview Questions from PDF
  const handleAiExtract = async (e) => {
    e.preventDefault();
    if (!pdfFile) {
      toast.error('Please upload a PDF syllabus or lecture note file first!');
      return;
    }
    setAnalyzingPdf(true);
    try {
      const formData = new FormData();
      formData.append('pdf_file', pdfFile);
      formData.append('subject', data?.subject || 'General');
      formData.append('difficulty', aiDifficulty);
      formData.append('save_to_bank', saveToBank ? 'true' : 'false');

      const res = await api.post('/teacher/exam/ai-extract-from-pdf', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setExtractedQuestions(res.data);
      toast.success(`✨ Formulated Section A (2M) & Section B (5M) questions from PDF!`);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to analyze PDF');
    } finally {
      setAnalyzingPdf(false);
    }
  };

  // AI Instant Generate & Download Exam PDF
  const handleAiDownloadPdf = async () => {
    if (!pdfFile) {
      toast.error('Please upload a PDF syllabus or lecture note file!');
      return;
    }
    setGeneratingPdf(true);
    try {
      const formData = new FormData();
      formData.append('pdf_file', pdfFile);
      formData.append('exam_title', examTitle);
      formData.append('total_marks', aiTotalMarks);
      formData.append('difficulty', aiDifficulty);
      formData.append('duration', aiDuration);
      formData.append('subject', data?.subject || 'General');

      // Use axios blob request
      const token = localStorage.getItem('token');
      const response = await api.post('/teacher/exam/ai-generate-pdf', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        responseType: 'blob'
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Exam_Paper_${data?.subject || 'Course'}_${aiDifficulty}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('🎉 Official Examination Paper (Section A: 2M & Section B: 5M) downloaded!');
    } catch (err) {
      let errorMsg = 'Failed to generate exam PDF';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const json = JSON.parse(text);
          if (json.error) errorMsg = json.error;
        } catch {
          // ignore parsing error
        }
      } else if (err.response?.data?.error) {
        errorMsg = err.response.data.error;
      }
      toast.error(errorMsg);
    } finally {
      setGeneratingPdf(false);
    }
  };

  const handleAddExamQuestion = async (e) => {
    e.preventDefault();
    setAddingQ(true);
    try {
      await api.post('/teacher/exam/add-question', {
        question_text: questionText,
        difficulty,
        marks: parseInt(marks)
      });
      toast.success('Question committed to exam question bank!');
      setQuestionText('');
    } catch {
      toast.error('Failed to add question');
    } finally {
      setAddingQ(false);
    }
  };

  if (loading) {
    return <div className="skeleton" style={{ height: 350 }} />;
  }

  const subject = data?.subject || 'General';
  const totalPct = Number(easyPct) + Number(medPct) + Number(hardPct);

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <div>
          <h2>Examination Question Paper Generator</h2>
          <p>Generate formal examination papers with <strong>Section A (2-Marks)</strong> & <strong>Section B (5-Marks)</strong> directly from uploaded PDF chapters or lecture notes</p>
        </div>
      </div>

      {/* Navigation Mode Tabs */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' }}>
        <button 
          className={`btn ${activeTab === 'ai_pdf' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('ai_pdf')}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Sparkles size={18} /> 🤖 AI Exam Paper from PDF
        </button>
        <button 
          className={`btn ${activeTab === 'bank' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('bank')}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Sliders size={18} /> 📊 Question Bank Generator
        </button>
        <button 
          className={`btn ${activeTab === 'manual_add' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setActiveTab('manual_add')}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Plus size={18} /> ✍️ Add Custom Question
        </button>
      </div>

      {/* MODE 1: AI PDF Auto Exam Paper Generator */}
      {activeTab === 'ai_pdf' && (
        <div>
          <div className="grid-1-1 mb-4">
            {/* Upload & Configure Card */}
            <div className="card">
              <div className="card-header">
                <h3><Sparkles size={20} color="#f59e0b" /> Step 1: Upload Notes / Questions PDF</h3>
                <span className="badge badge-primary">{subject}</span>
              </div>

              <form onSubmit={handleAiExtract}>
                <div className="form-group">
                  <label>Upload Study Material, Chapter, or Questions (PDF)</label>
                  <div style={{
                    border: '2px dashed var(--border)',
                    borderRadius: 'var(--radius-lg)',
                    padding: '22px',
                    textAlign: 'center',
                    background: 'var(--bg-input)',
                    marginBottom: 12
                  }}>
                    <UploadCloud size={36} color="var(--primary)" style={{ margin: '0 auto 8px auto', display: 'block' }} />
                    <p style={{ margin: 0, fontSize: '0.88rem', fontWeight: 600 }}>
                      {pdfFile ? pdfFile.name : 'Click to select or drop PDF file here'}
                    </p>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>AI extracts concepts, definitions, and questions</span>
                    <input 
                      type="file" 
                      accept=".pdf"
                      onChange={(e) => setPdfFile(e.target.files[0])}
                      style={{ marginTop: 12, display: 'block', width: '100%', fontSize: '0.85rem' }}
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Examination Title</label>
                  <input 
                    type="text" 
                    className="form-control"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    placeholder="e.g. Semester End Examination — 2026"
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Difficulty Tier</label>
                    <select 
                      className="form-control" 
                      value={aiDifficulty} 
                      onChange={(e) => setAiDifficulty(e.target.value)}
                    >
                      <option value="Easy">Easy Tier (Foundational definitions & direct concepts)</option>
                      <option value="Medium">Medium Tier (Standard university exam questions)</option>
                      <option value="Hard">Hard Tier (Advanced architectural & analytical questions)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Total Maximum Marks (Type any marks e.g. 20, 25, 40, 50...)</label>
                    <input 
                      type="number"
                      min="10"
                      max="150"
                      className="form-control" 
                      value={aiTotalMarks} 
                      onChange={(e) => setAiTotalMarks(e.target.value)}
                      placeholder="e.g. 50"
                      required
                    />
                    {/* Quick Presets */}
                    <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
                      {['25', '40', '50', '75', '80', '100'].map((pm) => (
                        <button
                          key={pm}
                          type="button"
                          className={`btn btn-sm ${aiTotalMarks === pm ? 'btn-primary' : 'btn-outline'}`}
                          style={{ padding: '2px 8px', fontSize: '0.75rem' }}
                          onClick={() => setAiTotalMarks(pm)}
                        >
                          {pm}M
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Live Section Breakdown Pill */}
                {(() => {
                  const bd = getMarksBreakdown(aiTotalMarks);
                  return (
                    <div style={{ 
                      padding: '10px 14px', 
                      background: 'var(--bg-input)', 
                      borderRadius: 'var(--radius-md)', 
                      border: '1px solid var(--border)',
                      marginBottom: 14,
                      fontSize: '0.84rem'
                    }}>
                      <div style={{ fontWeight: 700, color: 'var(--primary)', marginBottom: 2 }}>
                        📊 Target Question Breakdown ({aiTotalMarks} Marks Total):
                      </div>
                      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
                        <span className="badge badge-success">
                          Section A: {bd.secA} Questions × 2M = {bd.marksA} Marks
                        </span>
                        <span className="badge badge-info">
                          Section B: {bd.secB} Questions × 5M = {bd.marksB} Marks
                        </span>
                      </div>
                    </div>
                  );
                })()}

                <div className="form-row">
                  <div className="form-group">
                    <label>Time Duration</label>
                    <input 
                      type="text" 
                      className="form-control"
                      value={aiDuration}
                      onChange={(e) => setAiDuration(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group" style={{ display: 'flex', alignItems: 'center', paddingTop: 26 }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', margin: 0 }}>
                      <input 
                        type="checkbox" 
                        checked={saveToBank}
                        onChange={(e) => setSaveToBank(e.target.checked)}
                        style={{ width: 18, height: 18, accentColor: 'var(--primary)' }}
                      />
                      <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Save questions to Bank</span>
                    </label>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                  <button 
                    type="submit" 
                    className="btn btn-outline btn-block" 
                    disabled={analyzingPdf || !pdfFile}
                  >
                    {analyzingPdf ? '🧠 Analyzing PDF...' : '🔍 Analyze & Preview Questions'}
                  </button>

                  <button 
                    type="button" 
                    className="btn btn-primary btn-block"
                    onClick={handleAiDownloadPdf}
                    disabled={generatingPdf || !pdfFile}
                  >
                    <Download size={18} /> {generatingPdf ? 'Building PDF...' : '📄 Generate & Download PDF'}
                  </button>
                </div>
              </form>
            </div>

            {/* AI Generation Structure & Specifications */}
            <div className="card card-glass">
              <div className="card-header">
                <h3><Layers size={20} className="text-primary" /> Examination Paper Specifications</h3>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ background: 'var(--bg-input)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: 4 }}>
                    🏛️ College Header & Affiliation
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                    Official header: <strong>New Science Degree College</strong> (Affiliated to Osmania University • Ameerpet, Hyderabad) with Department and Subject details.
                  </p>
                </div>

                <div style={{ background: 'var(--success-bg)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--success-text)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="badge badge-success">Section A</span> 2-Marks Short Answer Questions
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--success-text)' }}>
                    Direct conceptual questions, definitions, theorems, and fundamental properties formulated by AI from your document.
                  </p>
                </div>

                <div style={{ background: 'var(--info-bg)', padding: 14, borderRadius: 'var(--radius-md)', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--info-text)', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span className="badge badge-info">Section B</span> 5-Marks Long Answer Questions
                  </div>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--info-text)' }}>
                    Detailed descriptive essays, architectural workflows, comparative evaluations, and case studies.
                  </p>
                </div>
              </div>

              {pdfFile && (
                <div style={{ marginTop: 20, padding: 12, background: 'var(--success-bg)', borderRadius: 'var(--radius-md)', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--success-text)', fontWeight: 700, fontSize: '0.86rem' }}>
                    <CheckCircle size={18} /> Ready: {pdfFile.name}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Extracted Questions Preview Panel */}
          {extractedQuestions && (
            <div className="card mb-4">
              <div className="card-header">
                <h3><BookOpen size={20} className="text-primary" /> Generated Questions Preview ({extractedQuestions.total_extracted} Total)</h3>
                <button className="btn btn-success btn-sm" onClick={handleAiDownloadPdf} disabled={generatingPdf}>
                  <Download size={16} /> Download Exam Paper (PDF)
                </button>
              </div>

              {/* Section A (2 Marks) */}
              <div style={{ marginBottom: 24 }}>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--primary)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-success">SECTION A</span> Short Answer Conceptual Questions (2 Marks each)
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {extractedQuestions.section_a.map((q, idx) => (
                    <div key={idx} style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.9rem' }}><strong>Q{idx + 1}.</strong> {q.question_text}</span>
                      <span className="badge badge-success">[2 Marks]</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section B (5 Marks) */}
              <div>
                <h4 style={{ fontSize: '0.95rem', color: 'var(--primary)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-info">SECTION B</span> Long Answer Descriptive Questions (5 Marks each)
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {extractedQuestions.section_b.map((q, idx) => (
                    <div key={idx} style={{ background: 'var(--bg-input)', padding: '12px 16px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.9rem' }}><strong>Q{idx + 1}.</strong> {q.question_text}</span>
                      <span className="badge badge-info">[5 Marks]</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: Question Bank Generator */}
      {activeTab === 'bank' && (
        <div className="grid-1-1 mb-4">
          <div className="card">
            <div className="card-header">
              <h3><Sliders size={18} color="#f59e0b" /> Generate from Question Bank ({subject})</h3>
            </div>
            <form action="/generate_exam_pdf" method="POST" target="_blank">
              <div className="form-group">
                <label>Total Maximum Marks</label>
                <input 
                  type="number" 
                  name="total_marks"
                  className="form-control" 
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Easy Level Weight ({easyPct}%)</label>
                <input 
                  type="range" 
                  name="easy_pct"
                  min="0" 
                  max="100" 
                  value={easyPct} 
                  onChange={(e) => setEasyPct(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div className="form-group">
                <label>Medium Level Weight ({medPct}%)</label>
                <input 
                  type="range" 
                  name="med_pct"
                  min="0" 
                  max="100" 
                  value={medPct} 
                  onChange={(e) => setMedPct(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div className="form-group">
                <label>Hard Level Weight ({hardPct}%)</label>
                <input 
                  type="range" 
                  name="hard_pct"
                  min="0" 
                  max="100" 
                  value={hardPct} 
                  onChange={(e) => setHardPct(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ marginBottom: 16, fontSize: '0.85rem', color: totalPct === 100 ? 'var(--success)' : 'var(--danger)', fontWeight: 700 }}>
                Total Weightage: {totalPct}% {totalPct !== 100 && '(Must equal exactly 100%)'}
              </div>

              <button 
                type="submit" 
                className="btn btn-success btn-block btn-lg" 
                disabled={totalPct !== 100}
              >
                <Download size={18} /> 📄 Generate Paper from Bank
              </button>
            </form>
          </div>

          <div className="card card-glass">
            <div className="card-header">
              <h3>💡 Tip for Faculty</h3>
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
              The Question Bank Generator draws stored questions from the database matching your subject (<strong>{subject}</strong>).
              <br /><br />
              You can also use the <strong>AI Exam Paper from PDF</strong> tab to upload your notes and have the system auto-populate your question bank!
            </p>
          </div>
        </div>
      )}

      {/* MODE 3: Add Manual Question */}
      {activeTab === 'manual_add' && (
        <div className="card" style={{ maxWidth: 640 }}>
          <div className="card-header">
            <h3><Plus size={18} className="text-primary" /> Add Custom Question to Bank ({subject})</h3>
          </div>
          <form onSubmit={handleAddExamQuestion}>
            <div className="form-group">
              <label>Question Statement</label>
              <textarea 
                className="form-control" 
                rows={3} 
                placeholder="Ex: Define the concept of Normalization and explain 1NF, 2NF, and 3NF."
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Difficulty Tier</label>
                <select className="form-control" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="Easy">Easy Level (Section A)</option>
                  <option value="Medium">Medium Level (Section B)</option>
                  <option value="Hard">Hard Level (Section B)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Marks Weightage</label>
                <select className="form-control" value={marks} onChange={(e) => setMarks(e.target.value)}>
                  <option value="2">2 Marks (Short Answer)</option>
                  <option value="5">5 Marks (Long Answer)</option>
                  <option value="10">10 Marks (Essay)</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={addingQ}>
              {addingQ ? 'Storing Question...' : '📥 Store Question in Bank'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
