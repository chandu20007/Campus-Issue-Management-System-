import React, { useState } from 'react';
import API from '../services/api';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [roleHint, setRoleHint] = useState('student');
  const [loginError, setLoginError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const res = await API.post('/auth/login', { email, password });
      const token = res?.data?.token;
      const serverUser = res?.data?.user;
      // serverUser.role is authoritative
      const serverRole = serverUser?.role || null;

      if (token) {
        if (serverRole && roleHint && serverRole !== roleHint) {
          // role mismatch — don't log in, show a helpful message
          const msg = 'Selected role does not match registered role. Please select the correct role.';
          setLoginError(msg);
          toast.error(msg);
          return;
        }

        // success: proceed to store token and navigate
        login(token);
        toast.success('Logged in');
      } else {
        const msg = 'Login failed: no token returned.';
        setLoginError(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error('Login error', err);
      const serverMsg = err?.response?.data?.error || 'Login failed: invalid credentials';
      setLoginError(serverMsg);
      toast.error(serverMsg);
    }
  };

  return (
    <div className="login-bg">
      <form onSubmit={handleLogin} className="login-card">
        <div className="login-brand">
          <div>
            <strong>Campus Complaint System</strong>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Sign in to your account</div>
          </div>
        </div>
        <h2>Welcome back</h2>
        <input
          type="email"
          placeholder="Email"
          className="login-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          className="login-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div style={{ marginBottom: 8 }}>
          <label style={{ fontSize: 12, color: '#475569', marginRight: 8 }}>I am a</label>
          <select value={roleHint} onChange={(e) => setRoleHint(e.target.value)} style={{ padding: '6px 8px', borderRadius: 6 }}>
            <option value="student">Student</option>
            <option value="staff">Staff</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        {loginError && (
          <div style={{ color: '#ef4444', marginBottom: 8, fontSize: 13 }} role="alert">
            {loginError}
          </div>
        )}
        <button className="login-button">Login</button>
        <div className="login-footer">
          <div style={{ marginTop: 8 }}>
            <Link to="/forgot-password" className="text-blue-600">Forgot password?</Link>
          </div>
          <div style={{ marginTop: 8 }}>
            No account? <Link to="/register" className="text-blue-600">Register</Link>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Login;
