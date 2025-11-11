import React, { useState, useEffect } from 'react';
import API from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const Progress = () => {
  const [complaintId, setComplaintId] = useState('');
  const [note, setNote] = useState('');
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [entries, setEntries] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [allEntries, setAllEntries] = useState([]);
  const { user } = useAuth();
  const role = user?.role;

  const onFiles = (e) => {
    setFiles(Array.from(e.target.files || []));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!complaintId) return toast.error('Enter complaint id');
    if (files.length === 0 && !note) return toast.error('Attach files or provide a short note');
    setLoading(true);
    try {
      const fd = new FormData();
      files.forEach(f => fd.append('files', f));
      if (note) fd.append('note', note);
      const res = await API.post(`/complaints/${complaintId}/progress`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      toast.success('Progress uploaded');
      setNote('');
      setFiles([]);
  // refresh entries
  fetchEntries();
  // refresh aggregated list too so students/staff see the new update
  try { fetchAllEntries(); } catch (e) { /* ignore */ }
    } catch (err) {
      console.error(err);
      toast.error('Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const fetchEntries = async () => {
    if (!complaintId) return;
    try {
      const res = await API.get(`/complaints/${complaintId}/progress`);
      setEntries(res.data || []);
    } catch (err) {
      console.error('Failed to fetch progress', err);
      toast.error('Failed to fetch progress entries');
    }
  };

  const fetchAllEntries = async () => {
    try {
      const res = await API.get('/complaints/progress/all');
      setAllEntries(res.data || []);
    } catch (err) {
      console.error('Failed to fetch aggregated progress', err);
    }
  };

  const renderFile = (f) => {
    const url = f.url || '';
    const mime = (f.mimetype || '').toLowerCase();
    if (mime.startsWith('image/')) return <img src={url} alt={f.filename} style={{ maxWidth: 220, maxHeight: 160 }} />;
    if (mime.startsWith('video/')) return <video src={url} controls style={{ maxWidth: 320, maxHeight: 220 }} />;
    return <a href={url} target="_blank" rel="noreferrer">{f.filename}</a>;
  };

  // Fetch complaints accessible to the current staff user so they can select
  useEffect(() => {
    let mounted = true;
    const fetchComplaints = async () => {
      try {
        const res = await API.get('/complaints/all');
        if (!mounted) return;
        setComplaints(res.data || []);
      } catch (err) {
        console.error('Failed to fetch complaints for staff', err);
      }
    };
  fetchComplaints();
  // also fetch aggregated progress entries on mount so students see them without clicking Refresh
  try { fetchAllEntries(); } catch (e) { /* ignore */ }
  return () => { mounted = false; };
  }, []);

  return (
    <div style={{ width: '100%', display: 'flex', justifyContent: 'center', paddingTop: 32, paddingBottom: 64 }}>
      <div style={{ width: '95%', maxWidth: 1100 }}>
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <h2 style={{ margin: 0, fontSize: 24 }}>Progress Updates</h2>
          <p style={{ margin: '8px 0 0 0', color: '#6b7280' }}>Staff can upload photos, videos or notes documenting progress and proof of resolution.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: role === 'staff' ? '1fr 420px' : '1fr', gap: 20, alignItems: 'start' }}>
          {role === 'staff' && (
            <div style={{ background: '#fff', borderRadius: 10, boxShadow: '0 6px 18px rgba(15,23,42,0.06)', padding: 20 }}>
              <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
                <label className="field-label">Select complaint (required)</label>
                <select className="input" value={complaintId} onChange={e => setComplaintId(e.target.value)}>
                  <option value="">-- Select a complaint --</option>
                  {complaints.map(c => (
                    <option key={c._id} value={c._id}>{c.title} {c.reference_id ? `(${c.reference_id})` : ''}</option>
                  ))}
                </select>

                <label className="field-label">Note (optional)</label>
                <textarea className="input textarea" value={note} onChange={e => setNote(e.target.value)} placeholder="Optional short note about this update" />

                <label className="field-label">Attach images or videos</label>
                <input type="file" accept="image/*,video/*" multiple onChange={onFiles} />

                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <button className="btn-primary" disabled={loading || !complaintId} type="submit">{loading ? 'Uploading...' : 'Upload progress'}</button>
                  <button type="button" className="btn" onClick={fetchEntries} disabled={!complaintId}>Fetch entries</button>
                </div>
              </form>
            </div>
          )}

          <div style={{ background: '#fff', borderRadius: 10, boxShadow: '0 6px 18px rgba(15,23,42,0.06)', padding: 18 }}>
            <h3 style={{ marginTop: 0 }}>Progress Entries</h3>
            {/* If staff used the per-complaint fetch, show those entries; otherwise show aggregated list */}
            {role === 'staff' && entries.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {entries.map((p, idx) => (
                  <div key={`local-${idx}`} style={{ borderRadius: 8, padding: 12, background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{p.uploader_name || 'staff'}</div>
                        <div className="text-xs text-gray-600">{p.timestamp}</div>
                      </div>
                    </div>
                    {p.note && <div style={{ marginTop: 6 }}>{p.note}</div>}

                    <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                      {p.files && p.files.map((f) => (
                        <div key={f.filename} style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                          {renderFile(f)}
                          {/* filename caption removed per UX request */}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontWeight: 700 }}>Recent Progress Updates</div>
                  <div>
                    <button className="btn" onClick={fetchAllEntries}>Refresh</button>
                  </div>
                </div>
                {allEntries.length === 0 ? (
                  <p className="text-sm">No progress entries yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {allEntries.map((p, idx) => (
                      <div key={`agg-${idx}`} style={{ borderRadius: 8, padding: 12, background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 700 }}>{p.uploader_name || 'staff'}</div>
                            <div className="text-xs text-gray-600">{p.timestamp}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 13, fontWeight: 700 }}>{p.title}</div>
                            <div className="text-xs text-gray-600">{p.reference_id || p.complaint_id}</div>
                            {p.reporter_name && <div className="text-xs">Raised by: {p.reporter_name}</div>}
                          </div>
                        </div>
                        {p.note && <div style={{ marginTop: 6 }}>{p.note}</div>}

                        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                          {p.files && p.files.map((f) => (
                            <div key={f.filename} style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                              {renderFile(f)}
                              {/* filename caption removed per UX request */}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Progress;
