import React, { useState } from 'react';
import API, { getUserFromStorage } from '../services/api';
import { categorizeComplaint } from '../services/aiCategorizer';
import toast from 'react-hot-toast';

const ComplaintForm = ({ onSubmitted }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  // department and category are determined by AI; remove from form
  const [loading, setLoading] = useState(false);
  const [lastRef, setLastRef] = useState(null);

  // no need to load departments — AI will classify and the backend will route

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
  const ai = await categorizeComplaint(description);
      const user = getUserFromStorage();
      const user_id = user?.user_id || user?.userId || user?.userId || null;

      // The backend exposes create at /api/complaints/create
      // We omit department and category — AI will provide classification and backend can route accordingly.
      const res = await API.post('/complaints/create', {
        user_id,
        title,
        description,
        // include AI suggestions as hints for backend if desired
        ai_department: ai?.department,
        ai_priority: ai?.priority,
      });
      const created = res.data || {};
      const ref = created.reference_id || created.referenceId || null;
  setLastRef(ref || null);
  toast.success(ref ? `Complaint submitted — Ref: ${ref}` : 'Complaint submitted!');
      setTitle('');
      setDescription('');
      onSubmitted();
    } catch (err) {
      toast.error('Error submitting complaint');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <form id="raise-form" onSubmit={handleSubmit} className="raise-form-card">
        <div className="raise-form-header">
          <h2 className="raise-title">Raise Complaint</h2>
          <p className="raise-sub">Let us know what issue you're facing</p>
        </div>

        <div className="raise-form-body">
          <label className="field-label">Complaint Title</label>
          <input className="input" placeholder="Complaint title" value={title} onChange={(e) => setTitle(e.target.value)} required />

          <label className="field-label">Description</label>
          <textarea className="input textarea textarea-large" placeholder="Describe your issue in as much detail as you can. The AI will extract category and department automatically." value={description} onChange={(e) => setDescription(e.target.value)} required />

          <div style={{ marginTop: 22, display: 'flex', justifyContent: 'center' }}>
            <button type="submit" disabled={loading} className="btn-primary large">{loading ? 'Submitting...' : 'Submit complaint'}</button>
          </div>
        </div>
      </form>

      {lastRef && (
        <div style={{ marginTop: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ fontSize: 14 }}>Reference ID: <strong>{lastRef}</strong></div>
          <button className="btn-ghost" onClick={() => {
            try {
              navigator.clipboard.writeText(lastRef);
              toast.success('Reference copied');
            } catch (e) {
              toast.error('Copy failed');
            }
          }}>Copy</button>
        </div>
      )}
    </>
  );
};

export default ComplaintForm;
