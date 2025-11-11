import React, { useState } from 'react';
import API from '../services/api';
import toast from 'react-hot-toast';

const FeedbackForm = ({ complaintId, onSubmitted }) => {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // user_id is optional here; backend requires it. Try to pull from token.
      const token = localStorage.getItem('token');
      let user_id = null;
      if (token) {
        try {
          const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
          user_id = payload.user_id || null;
        } catch (err) {
          // ignore
        }
      }

      await API.post('/feedback/create', {
        complaint_id: complaintId,
        user_id,
        rating,
        comment,
      });

      toast.success('Feedback submitted');
      setComment('');
      setRating(5);
      if (onSubmitted) onSubmitted();
    } catch (err) {
      console.error(err);
      toast.error('Failed to submit feedback');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white p-4 rounded shadow-sm">
      <h3 className="font-semibold mb-2">Submit Feedback</h3>
      <label className="block text-sm mb-1">Rating</label>
      <select
        value={rating}
        onChange={(e) => setRating(Number(e.target.value))}
        className="border p-2 rounded w-full mb-3"
      >
        <option value={5}>5 - Excellent</option>
        <option value={4}>4 - Good</option>
        <option value={3}>3 - Okay</option>
        <option value={2}>2 - Poor</option>
        <option value={1}>1 - Very poor</option>
      </select>

      <label className="block text-sm mb-1">Comment</label>
      <textarea
        className="border p-2 rounded w-full mb-3"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional comment"
      />

      <button
        type="submit"
        disabled={loading}
        className="bg-blue-600 text-white px-4 py-2 rounded"
      >
        {loading ? 'Submitting...' : 'Submit Feedback'}
      </button>
    </form>
  );
};

export default FeedbackForm;
