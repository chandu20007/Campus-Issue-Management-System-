import React, { useEffect, useState } from 'react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';

const ComplaintListPage = () => {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const { user } = useAuth();

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await API.get('/complaints/all');
        if (!mounted) return;
        let items = (res.data || []).map(c => ({
          ...c,
          votes: Number(c.votes || 0),
          voted: !!c.voted,
        }));
        if (user?.role === 'staff' && user?.department) {
          items = items.filter((c) => (c.department || '').toLowerCase() === (user.department || '').toLowerCase());
        }
        setComplaints(items);
      } catch (err) {
        console.error('Failed to load complaints', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [user]);

  return (
    <div className="app-container" style={{ paddingTop: 24 }}>
      <h1 className="page-title">All Complaints</h1>

  <div className="table-card" style={{ marginTop: 18, maxWidth: '1200px' }}>
        {loading ? (
          <p>Loading complaints…</p>
        ) : (
          <div className="table-wrapper">
            <table className="complaints-table">
              <thead>
                <tr>
                  <th style={{ width: 48 }}>No.</th>
                  <th style={{ width: '40%' }}>Complaint</th>
                  <th>Student Name</th>
                  <th>Department</th>
                  <th>Priority</th>
                  <th>Votes</th>
                  <th>View</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {complaints.length === 0 ? (
                  <tr>
                    <td colSpan={8}>
                      {user?.role === 'staff'
                        ? `No complaints found for your department${user?.department ? ` (${user.department})` : ''}.`
                        : 'No complaints found.'}
                    </td>
                  </tr>
                ) : (
                  complaints.map((c, idx) => (
                    <tr key={c._id}>
                          <td style={{ width: 48, textAlign: 'center' }}>{idx + 1}</td>
                          <td>
                            <div className="complaint-title" style={{ fontWeight: 700 }}>{c.title}</div>
                          </td>
                          <td>{c.reporter_name || c.reporter || c.user_id || '—'}</td>
                          <td>{c.department || '—'}</td>
                          <td>
                            <span className={`priority-badge ${c.priority ? c.priority.toLowerCase() : ''}`}>{c.priority || 'Normal'}</span>
                          </td>
                          <td className="vote-cell">
                            <span className="vote-count">{c.votes || 0}</span>
                            {user?.role === 'student' && (
                              <button
                                className={`btn-vote ${c.voted ? 'voted' : ''}`}
                                onClick={async () => {
                                  try {
                                    const res = await API.post(`/complaints/${c._id}/vote`);
                                    // server returns { voted: bool, votes: number, complaint }
                                    const newVotes = res?.data?.votes ?? (c.votes || 0);
                                    const newVoted = Boolean(res?.data?.voted);
                                    setComplaints((prev) => prev.map(p => p._id === c._id ? { ...p, votes: newVotes, voted: newVoted } : p));
                                  } catch (err) {
                                    console.error('Failed to vote', err);
                                    alert('Failed to add/remove vote');
                                  }
                                }}
                              >
                                {c.voted ? 'Voted' : 'Vote'}
                              </button>
                            )}
                          </td>
                          <td style={{ textAlign: 'center' }}>
                            <button className="btn-view" onClick={() => { setSelectedComplaint(c); setShowModal(true); }}>View</button>
                          </td>
                          <td>
                            {user?.role === 'staff' ? (
                              <select className="login-input" value={c.status} onChange={async (e) => {
                                const newStatus = e.target.value;
                                try {
                                  await API.put(`/complaints/${c._id}/status`, { status: newStatus });
                                  // update local copy
                                  setComplaints((prev) => prev.map(p => p._id === c._id ? { ...p, status: newStatus } : p));
                                } catch (err) {
                                  console.error('Failed to update status', err);
                                  alert('Failed to update status');
                                }
                              }}>
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                                <option value="Closed">Closed</option>
                                <option value="Rejected">Rejected</option>
                              </select>
                            ) : (
                              <span className={`badge ${c.status === 'Resolved' ? 'badge-green' : 'badge-yellow'}`}>{c.status}</span>
                            )}
                          </td>
                        </tr>
                  ))
                )}
              </tbody>
            </table>
              {showModal && selectedComplaint && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                  <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                    <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                    <h2 style={{ marginTop: 6 }}>{selectedComplaint.title}</h2>
                    <div style={{ marginTop: 12, color: '#334155', whiteSpace: 'pre-wrap' }}>{selectedComplaint.description}</div>
                  </div>
                </div>
              )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ComplaintListPage;
