import React, { useEffect, useState, useMemo } from 'react';
import API from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Profile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [complaints, setComplaints] = useState([]);
  const [progressMap, setProgressMap] = useState({}); // complaintId -> entries
  const [progressLoading, setProgressLoading] = useState({});
  const [checkingRef, setCheckingRef] = useState(false);
  const [refInput, setRefInput] = useState('');
  const [lookupResult, setLookupResult] = useState(null);

  const { user: authUser } = useAuth();

  // merged view of profile (server) + auth token payload
  const mergedProfile = useMemo(() => Object.assign({}, profile || {}, authUser || {}), [profile, authUser]);
  const navigate = useNavigate();

  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    department: '',
    phone: '',
    address: '',
    designation: ''
  });

  useEffect(() => {
    // initialize edit form when profile/authUser changes
    if (mergedProfile) {
      // reuse the same exclude set as used in render to avoid editing internal claims
      const exclude = new Set(['password', 'exp', 'iat', 'nbf', 'jti', 'iss', 'aud']);
  // fields we do not allow editing (identifiers and intentionally excluded fields)
  const nonEditable = new Set(['user_id', 'sub', 'designation', 'role', 'created_at', 'createdAt']);

      // build an edit form only for keys that actually exist on the merged profile
      const editableKeys = Object.keys(mergedProfile).filter(k => !exclude.has(k) && !nonEditable.has(k));

      const form = {};
      editableKeys.forEach(k => {
        // prefer friendly alias for phone
        if (k === 'contact' && mergedProfile.phone === undefined) {
          form['phone'] = mergedProfile[k] || '';
        } else {
          form[k] = mergedProfile[k] ?? '';
        }
      });

      // keep backwards compatibility with common fields
      if (!('name' in form)) form.name = mergedProfile.name || '';
      if (!('email' in form)) form.email = mergedProfile.email || '';
      if (!('department' in form)) form.department = mergedProfile.department || '';
      if (!('phone' in form)) form.phone = mergedProfile.phone || mergedProfile.contact || '';
  // always allow entering a new password (blank by default)
  if (!('password' in form)) form.password = '';

      // Only update state if the computed form actually differs to avoid render loops
      try {
        const same = JSON.stringify(form) === JSON.stringify(editForm);
        if (!same) setEditForm(form);
      } catch (e) {
        // fallback: set it if comparison fails
        setEditForm(form);
      }
    }
  }, [mergedProfile, editForm]);

  useEffect(() => {
    let mounted = true;
    const fetchProfile = async () => {
      try {
        const res = await API.get('/auth/me');
        if (!mounted) return;
        setProfile(res.data.user);
        // Only fetch complaints for non-staff users
        if (res.data?.user?.role !== 'staff') {
          try {
            const mine = await API.get('/complaints/mine');
            if (!mounted) return;
            setComplaints(mine.data || []);
          } catch (err) {
            console.error('Failed to fetch user complaints', err);
          }
        }
      } catch (err) {
        console.error('Failed to fetch profile', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchProfile();
    return () => { mounted = false; };
  }, []);

  return (
    <>
      <div className="app-container" style={{ paddingTop: 24 }}>
        <div style={{ marginBottom: 18 }}>
          {/* Profile hero with campus background */}
          <div style={{
            height: 160,
            borderRadius: 12,
            /* updated to a neutral campus/profile hero image */
            backgroundImage: `url('https://images.unsplash.com/photo-1503424886302-3c6f28d5f7d1?auto=format&fit=crop&w=1600&q=60')`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(6,30,60,0.35), rgba(6,30,60,0.6))' }} />
            <div style={{ position: 'absolute', left: 24, bottom: 18, color: 'white' }}>
              <h2 style={{ margin: 0, fontSize: 22 }}>Profile</h2>
              <div style={{ opacity: 0.9, marginTop: 6 }}>{profile?.role === 'staff' ? 'View your details' : 'View your details and complaints'}</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 24 }}>
          <div style={{ flex: 1 }}>
            <div className="card" style={{ padding: 20 }}>
              <h2 style={{ marginTop: 0 }}>Profile</h2>
              {loading && <p>Loading...</p>}
              {!loading && (
                (() => {
                  // hide sensitive or internal fields
                  const exclude = new Set(['password', 'exp', 'iat', 'nbf', 'jti', 'iss', 'aud']);
                  // create a predictable key order: typical fields first
                  const preferredOrder = ['name', 'user_id', 'email', 'role', 'department', 'phone', 'designation', 'created_at'];
                  const keys = Array.from(new Set([...preferredOrder, ...Object.keys(mergedProfile)])).filter(k => !exclude.has(k));

                  return (
                    <div>
                      {/* Render Name, then User ID, then Department explicitly in that order */}
                      {mergedProfile.name && <p><strong>Name:</strong> {mergedProfile.name}</p>}
                      {(mergedProfile.user_id || mergedProfile.sub || mergedProfile.email) && (
                        <p><strong>User Id:</strong> {mergedProfile.user_id || mergedProfile.sub || mergedProfile.email}</p>
                      )}
                      {mergedProfile.department && <p><strong>Department:</strong> {mergedProfile.department}</p>}

                      {keys.map((k) => {
                        if (!(k in mergedProfile)) return null;
                        // skip those we already rendered explicitly
                        if (['name', 'user_id', 'sub', 'email', 'department'].includes(k)) return null;
                        let v = mergedProfile[k];
                        // friendly formatting for dates
                        if (k === 'created_at' && v) {
                          try { v = new Date(v).toLocaleString(); } catch (e) { /* keep as-is */ }
                        }
                        // avoid rendering empty values
                        if (v === null || v === undefined || v === '') return null;
                        return (
                          <p key={k}><strong>{k.replace(/_/g, ' ').replace(/\b\w/g, s => s.toUpperCase())}:</strong> {String(v)}</p>
                        );
                      })}
                    </div>
                  );
                })()
              )}
            </div>
            {profile?.role !== 'staff' && (
              <div className="card" style={{ marginTop: 12, padding: 16 }}>
                <h3 className="text-lg font-semibold">Your Complaints</h3>
                {complaints.length === 0 ? (
                  <p className="text-sm">You haven't submitted any complaints yet.</p>
                ) : (
                  <div className="space-y-3 mt-3">
                    {complaints.map((c) => (
                          <div key={c._id} className="border p-3 rounded bg-gray-50">
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <div style={{ flex: 1, paddingRight: 12 }}>
                                <div style={{ fontWeight: 700 }}>{c.title}</div>
                                <div className="text-xs text-gray-500">Department: {c.department}</div>
                                {c.reference_id && <div className="text-xs">Ref: <strong>{c.reference_id}</strong></div>}
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <div className="text-xs">Status: <span className={`badge ${c.status === 'Resolved' ? 'badge-green' : 'badge-yellow'}`}>{c.status}</span></div>
                                <div style={{ marginTop: 8, display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                                  <button className="btn" onClick={() => {
                                    try { navigator.clipboard.writeText(c.reference_id || ''); toast.success('Reference copied'); } catch (e) { toast.error('Copy failed'); }
                                  }}>Copy Ref</button>
                                  <button className="btn-ghost" onClick={async () => {
                                    const id = c._id;
                                    if (progressMap[id]) {
                                      const copy = { ...progressMap };
                                      delete copy[id];
                                      setProgressMap(copy);
                                      return;
                                    }
                                    try {
                                      setProgressLoading(prev => ({ ...prev, [id]: true }));
                                      const res = await API.get(`/complaints/${id}/progress`);
                                      setProgressMap(prev => ({ ...prev, [id]: res.data || [] }));
                                    } catch (err) {
                                      console.error('Failed to fetch progress', err);
                                      toast.error('Failed to load progress');
                                    } finally {
                                      setProgressLoading(prev => ({ ...prev, [id]: false }));
                                    }
                                  }}>{progressLoading[c._id] ? 'Loading...' : (progressMap[c._id] ? 'Hide Progress' : 'View Progress')}</button>
                                </div>
                              </div>
                            </div>

                            {/* 'Raised by' removed from student view per UX request */}

                            {progressMap[c._id] && (
                              <div style={{ marginTop: 12 }}>
                                <h4 style={{ margin: '6px 0' }}>Progress updates</h4>
                                {progressMap[c._id].length === 0 ? (
                                  <div className="text-sm">No progress entries yet.</div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                                    {progressMap[c._id].map((p, i) => (
                                      <div key={i} style={{ padding: 8, borderRadius: 8, background: '#f9fafb' }}>
                                        {/* Staff name and timestamp */}
                                        <div>
                                          <strong>{p.uploader_name || 'staff'}</strong>
                                          <div className="text-xs text-gray-500">{p.timestamp}</div>
                                        </div>

                                        {/* Complaint title (placed under staff name as requested) */}
                                        <div style={{ marginTop: 6 }} className="text-sm text-gray-600">Complaint: <strong>{c.title}</strong> ({c._id})</div>

                                        {/* Media (images / videos) shown before the note */}
                                        <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                                          {p.files && p.files.map(f => (
                                            <div key={f.filename} style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'center' }}>
                                              {f.mimetype && f.mimetype.startsWith('image/') ? (
                                                <img src={f.url} alt={f.filename} style={{ maxWidth: 160, maxHeight: 120, borderRadius: 6 }} />
                                              ) : f.mimetype && f.mimetype.startsWith('video/') ? (
                                                <video src={f.url} controls style={{ maxWidth: 240, maxHeight: 160, borderRadius: 6 }} />
                                              ) : (
                                                <a href={f.url} target="_blank" rel="noreferrer">{f.filename}</a>
                                              )}
                                              {/* filename caption removed per UX request */}
                                            </div>
                                          ))}
                                        </div>

                                        {/* Note displayed after media */}
                                        {p.note && <div style={{ marginTop: 8 }}>{p.note}</div>}
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                  </div>
                )}
                {/* Reference ID status check removed per requirements */}
              </div>
            )}
          </div>
          <div style={{ width: 320 }}>
            <div className="card" style={{ padding: 20 }}>
              <h3>Quick Actions</h3>
              {!editMode ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button className="btn-primary medium" onClick={() => setEditMode(true)}>Edit Profile</button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {/* Render inputs only for keys present in editForm (dynamic) */}
                  {/* Render only the requested fields in the specified order */}
                  {['name', 'email', 'department', 'address', 'phone', 'password'].map((k) => {
                    if (!(k in editForm)) return null;
                    const label = k === 'phone' ? 'Phone number' : (k === 'password' ? 'New password' : k.replace(/_/g, ' ').replace(/\b\w/g, s => s.toUpperCase()));
                    return (
                      <div key={k}>
                        <label style={{ fontSize: 12, marginTop: 6 }}>{label}</label>
                        <input
                          className="input"
                          type={k === 'password' ? 'password' : 'text'}
                          value={editForm[k] ?? ''}
                          onChange={e => setEditForm({ ...editForm, [k]: e.target.value })}
                        />
                      </div>
                    );
                  })}

                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button className="btn-primary medium" disabled={saving} onClick={async () => {
                      setSaving(true);
                      try {
                        const res = await API.patch('/auth/me', editForm);
                        setProfile(res.data.user);
                        toast.success('Profile updated');
                        setEditMode(false);
                      } catch (err) {
                        console.error(err);
                        toast.error('Failed to update profile');
                      } finally {
                        setSaving(false);
                      }
                    }}>{saving ? 'Saving...' : 'Save'}</button>
                    <button className="btn" disabled={saving} onClick={() => { setEditMode(false); }} >Cancel</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Profile;
