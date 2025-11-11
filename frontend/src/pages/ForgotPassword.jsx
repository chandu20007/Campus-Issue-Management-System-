import React, { useState } from 'react';
import API from '../services/api';
import toast from 'react-hot-toast';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [resetLink, setResetLink] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await API.post('/auth/forgot-password', { email });
      toast.success('If the email is registered, you will receive instructions.');
      if (data && data.reset_link) setResetLink(data.reset_link);
    } catch (err) {
      console.error(err);
      toast.error('Failed to request password reset');
    }
  };

  return (
    <div className="h-screen flex items-center justify-center bg-blue-100">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow-md w-80">
        <h2 className="text-lg font-semibold mb-4">Reset Password</h2>
        <p className="text-sm mb-3">Enter your email and we'll send reset instructions.</p>
        <input
          type="email"
          placeholder="Email"
          className="border w-full p-2 rounded mb-3"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="bg-blue-600 text-white w-full py-2 rounded">Send reset email</button>
        {resetLink && (
          <div className="mt-3 text-sm text-gray-700">
            <p>Development reset link (use only in dev):</p>
            <a href={resetLink} className="text-blue-600 break-all">{resetLink}</a>
          </div>
        )}
      </form>
    </div>
  );
};

export default ForgotPassword;
