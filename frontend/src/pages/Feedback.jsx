import React, { useState } from 'react';
import API, { getUserFromStorage } from '../services/api';
import toast from 'react-hot-toast';

const Feedback = () => {
  // single-column layout: rating above, comment below, one submit button
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setLoading(true);
    try {
      const user = getUserFromStorage();
      const user_id = user?.user_id || user?.sub || user?.email || null;
      await API.post('/feedback/create', {
        complaint_id: null,
        user_id,
        rating: rating || 5,
        comment: comment || '',
      });
      toast.success('Feedback submitted — thank you');
      // reset
      setRating(5);
      setComment('');
    } catch (err) {
      console.error(err);
      toast.error('Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="feedback-page">
      <div className="app-container" style={{ paddingTop: 24 }}>
        <h1 className="page-title">Feedback</h1>
        <p className="page-sub">Your feedback helps us improve. Please provide suggestions or rate the issue handling experience.</p>

        <div className="feedback-stack">
          <div className="card p-6 feedback-block">
            <h3 style={{ marginTop: 0, textAlign: 'center' }}>Rate the handling experience</h3>
            <div style={{ marginTop: 8, color: '#475569' }}>&nbsp;</div>
            <FeedbackForm rating={rating} setRating={setRating} />
          </div>

          <div className="card p-6 feedback-block">
            <h3 style={{ marginTop: 0, textAlign: 'center' }}>Comment</h3>
            <p style={{ color: '#475569', textAlign: 'center' }}>Tell us more about your experience (optional)</p>
            <FeedbackFormComment comment={comment} setComment={setComment} />
          </div>

          <div style={{ marginTop: 12, textAlign: 'center' }}>
            <button className="btn-submit feedback-submit-button" onClick={handleSubmit} disabled={loading}>{loading ? 'Sending...' : 'Submit Feedback'}</button>
          </div>
        </div>
      </div>
    </div>
  );
};

const FeedbackForm = ({ rating, setRating }) => {
  // rating control only — no submit button here. The right-side "Submit Feedback" will send both rating and comment.
  const setRatingValue = (v) => setRating(v);

  return (
    <div style={{ marginTop: 12, width: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
        <label className="field-label" style={{ display: 'block', marginBottom: 8, textAlign: 'center' }}>Rating</label>
        <div className="rating-stars" role="radiogroup" aria-label="Rating" style={{ justifyContent: 'center' }}>
          {[1,2,3,4,5].map((n) => (
            <button
              key={n}
              type="button"
              className={`star ${n <= rating ? 'filled' : ''}`}
              onClick={() => setRatingValue(n)}
              aria-checked={n === rating}
              role="radio"
            >
              {n <= rating ? '★' : '☆'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const FeedbackFormComment = ({ comment, setComment }) => {
  return (
    <div style={{ marginTop: 12, width: '100%', display: 'flex', justifyContent: 'center' }}>
      <textarea className="input textarea" rows={12} value={comment} onChange={e => setComment(e.target.value)} placeholder="Describe your experience, suggestions, or comments here..." style={{ width: '90%' }} />
    </div>
  );
};

export default Feedback;
