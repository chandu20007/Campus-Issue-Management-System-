import React, { useEffect, useState } from 'react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ComplaintList = ({ complaints: initialComplaints = null }) => {
  const [complaints, setComplaints] = useState(initialComplaints || []);
  const { user } = useAuth();
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const fetchComplaints = async () => {
    const { data } = await API.get('/complaints/all');
    let items = (data || []).map(c => ({ ...c, votes: Number(c.votes || 0), voted: !!c.voted }));
    // If logged-in user is staff, show only complaints for their department
    if (user?.role === 'staff' && user?.department) {
      items = items.filter((c) => (c.department || '').toLowerCase() === (user.department || '').toLowerCase());
    }
    setComplaints(items);
  };

  const updateStatus = async (id, newStatus) => {
    try {
      await API.put(`/complaints/${id}/status`, { status: newStatus });
      toast.success('Status updated');
      // refresh list
      fetchComplaints();
    } catch (err) {
      console.error('Failed to update status', err);
      toast.error('Failed to update status');
    }
  };

  useEffect(() => {
    if (!initialComplaints) {
      fetchComplaints();
    }
  }, [initialComplaints]);

  return (
    <div className="mt-6">
      <h2 className="text-lg font-semibold mb-2">Your Complaints</h2>
      <div className="space-y-3">
          {complaints.length === 0 ? (
          <p>{user?.role === 'staff' ? `No complaints found for your department${user?.department ? ` (${user.department})` : ''}.` : 'No complaints submitted yet.'}</p>
        ) : (
          complaints.map((c) => (
            <div key={c._id} className="border p-3 rounded bg-gray-50 hover:shadow-md transition-transform">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold complaint-title" style={{ maxWidth: '100%' }}>{c.title}</h3>
                  <div style={{ marginTop: 8 }}>
                    <button className="btn-view" onClick={() => { setSelectedComplaint(c); setShowModal(true); }}>View</button>
                  </div>
                  {c.reference_id && (
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <div className="text-xs text-gray-500">Ref: {c.reference_id}</div>
                      <button className="btn-ghost" onClick={() => {
                        try {
                          navigator.clipboard.writeText(c.reference_id);
                          toast.success('Reference copied');
                        } catch (e) {
                          toast.error('Copy failed');
                        }
                      }}>Copy</button>
                    </div>
                  )}
                  <div className="text-xs text-gray-500 mt-2">Department: {c.department || '—'}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div>
                    {user?.role === 'staff' ? (
                      <select value={c.status} onChange={(e) => updateStatus(c._id, e.target.value)} className="login-input">
                        <option value="Pending">Pending</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                        <option value="Closed">Closed</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    ) : (
                      <span className={`badge ${c.status === 'Resolved' ? 'badge-green' : 'badge-yellow'}`}>{c.status}</span>
                    )}
                  </div>
                  {c.reporter_name && (
                    <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{c.reporter_name}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{c.reporter_email}</div>
                      <div style={{ fontSize: 11, color: '#475569' }}>{c.reporter_role}</div>
                    </div>
                  )}
                  <div style={{ marginTop: 8 }} className="text-xs">Priority: {c.priority}</div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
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
  );
};

export default ComplaintList;
