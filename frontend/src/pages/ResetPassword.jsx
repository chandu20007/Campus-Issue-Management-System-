import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import API from '../services/api';
import toast from 'react-hot-toast';

function useQuery() {
  return new URLSearchParams(useLocation().search);
}

const ResetPassword = () => {
  const query = useQuery();
  const navigate = useNavigate();
  const token = query.get('token');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  useEffect(() => {
    if (!token) {
      toast.error('Missing reset token');
      navigate('/login');
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirm) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      const { data } = await API.post('/auth/reset-password', { token, new_password: newPassword });
      toast.success('Password reset successful');
      navigate('/login');
    } catch (err) {
      console.error(err);
      toast.error('Failed to reset password');
    }
  };

  return (
    <div className="h-screen flex items-center justify-center bg-blue-100">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded shadow-md w-80">
        <h2 className="text-lg font-semibold mb-4">Set a new password</h2>
        <input
          type="password"
          placeholder="New password"
          className="border w-full p-2 rounded mb-3"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <input
          type="password"
          placeholder="Confirm new password"
          className="border w-full p-2 rounded mb-3"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
        <button type="submit" className="bg-blue-600 text-white w-full py-2 rounded">Reset password</button>
      </form>
    </div>
  );
};

export default ResetPassword;
