import React, { useState } from 'react';
import API, { getUserFromStorage } from '../services/api';
import toast from 'react-hot-toast';

const Support = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const user = getUserFromStorage();
      const payload = {
        name: name || user?.name || '',
        email: email || user?.email || '',
        subject,
        message,
      };
      await API.post('/support/contact', payload);
      toast.success('Support request sent — our team will contact you');
      setName(''); setEmail(''); setSubject(''); setMessage('');
    } catch (err) {
      console.error(err);
      toast.error('Failed to send support request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="support-page">
      <div className="app-container" style={{ paddingTop: 24 }}>
        <div className="support-hero">
          <div className="support-title">
            <h1>Support</h1>
            <h3>Contact Helpdesk</h3>
            <p>If you need assistance, fill the form below or email <strong>support@campus.example</strong>.</p>
          </div>
          <div className="support-form card">
            <form onSubmit={submit} className="support-form-grid">
              <div className="support-left">
                <div className="inline-fields">
                  <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} />
                  <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
                  <input placeholder="Subject" value={subject} onChange={e => setSubject(e.target.value)} />
                </div>
              </div>

              <div className="support-right">
                <textarea placeholder="Message" className="textarea" rows={10} value={message} onChange={e => setMessage(e.target.value)} />
              </div>

              {/* Submit row moved below the message box so the button appears after the textarea */}
              <div style={{ marginTop: 12 }} className="support-submit-row">
                <button type="submit" className="btn-submit" disabled={loading}>{loading ? 'Sending...' : 'Send to Support'}</button>
              </div>
            </form>

            <div className="support-faq" style={{ marginTop: 18 }}>
              <h4>FAQs</h4>
              <ul>
                <li>How do I submit a complaint? Use the Raise Complaint page.</li>
                <li>How can I track my complaint? Visit All Complaints and use the reference ID or filters.</li>
                <li>How long until my complaint is resolved? Resolution times vary by department.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Support;
