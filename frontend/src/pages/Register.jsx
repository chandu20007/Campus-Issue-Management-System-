import React, { useState } from 'react';
import API from '../services/api';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const Register = () => {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', age: '', department: '', year: '1', phone: '', address: '', contact: '' });
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev || !prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  };
  const engineeringDepartments = [
    'Computer Science',
    'Information Technology',
    'Electrical Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Chemical Engineering',
    'Biomedical Engineering',
    'Aerospace Engineering',
    'Industrial Engineering',
  ];

  const staffDepartments = [
    'IT Support',
    'Hostel',
    'Academics',
    'Maintenance',
    'Security',
    'Transport',
    'Library',
    'Sports',
    'Administration',
    'Health Center',
  ];
  const handleRegister = async (e) => {
    console.log('handleRegister invoked');
    e.preventDefault();
    // run client-side validation first
    const clientErrors = {};
    if (!form.name || form.name.trim().length < 2) clientErrors.name = 'Name is required (min 2 chars)';
    if (!form.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) clientErrors.email = 'Valid email is required';
    if (!form.password || form.password.length < 6) clientErrors.password = 'Password must be at least 6 characters';
    if (form.role === 'staff') {
      if (!form.department) clientErrors.department = 'Please select a department';
      if (!form.contact || form.contact.trim().length < 6) clientErrors.contact = 'Contact is required';
    }
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      toast.error('Please fix form errors before submitting');
      return;
    }

    try {
      setLoading(true);
      // build payload: remove empty-string fields and keep only relevant fields
      const payload = { ...form };
      // remove keys with empty string values to avoid sending '' for numeric fields
      Object.keys(payload).forEach((k) => {
        if (payload[k] === '') delete payload[k];
      });
      // convert numeric fields when present
      if (payload.age !== undefined) payload.age = Number(payload.age);
      if (payload.year !== undefined) payload.year = Number(payload.year);
      // remove student-only fields for staff registrations
      if (payload.role === 'staff') {
        delete payload.age;
        delete payload.year;
        delete payload.phone;
        delete payload.address;
      }
      // remove staff-only fields for student registrations
      if (payload.role === 'student') {
        delete payload.contact;
      }
      // detailed log
      console.log('Register payload (detailed):', JSON.stringify(payload, null, 2));
      const res = await API.post('/auth/register', payload);
      console.log('Register response', res?.data);
      toast.success('Registered successfully!');
      navigate('/login');
    } catch (err) {
      console.error('Registration failed', err);
      // show backend validation details if provided
      const resp = err?.response?.data;
      if (resp && resp.details) {
        // marshmallow returns details as dict
        const detailMsg = typeof resp.details === 'string' ? resp.details : JSON.stringify(resp.details);
        toast.error(detailMsg);
      } else if (resp && resp.error) {
        toast.error(resp.error);
      } else {
        const message = err?.message || 'Registration failed';
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-bg">
      <form onSubmit={handleRegister} className="login-card">
        <div className="login-brand">
          <div>
            <strong className="brand-title">Campus Issue Management System</strong>
            <div style={{ fontSize: 12, color: '#6b7280' }}>Create your account</div>
          </div>
        </div>

  <h2 className="page-heading">Create account</h2>

        <input
          placeholder="Full name"
          className="login-input"
          value={form.name}
          onChange={(e) => handleChange('name', e.target.value)}
        />
        <input
          type="email"
          placeholder="Email"
          className="login-input"
          value={form.email}
          onChange={(e) => handleChange('email', e.target.value)}
        />
        {errors.email && <div style={{ color: 'crimson', fontSize: 13, marginTop: -8, marginBottom: 8 }}>{errors.email}</div>}
        <label style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>Role</label>
        <select
          className="login-input"
          value={form.role}
          onChange={(e) => handleChange('role', e.target.value)}
        >
          <option value="student">Student</option>
          <option value="staff">Staff</option>
        </select>

        {/* Student specific fields */}
        {form.role === 'student' && (
          <>
            <input
              type="number"
              placeholder="Age"
              className="login-input"
              value={form.age}
              onChange={(e) => handleChange('age', e.target.value)}
            />

            <label style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>Department</label>
            <select
              className="login-input"
              value={form.department}
              onChange={(e) => handleChange('department', e.target.value)}
            >
              <option value="">Select department</option>
              {engineeringDepartments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <label style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>Year of study</label>
            <select
              className="login-input"
              value={form.year}
              onChange={(e) => handleChange('year', e.target.value)}
            >
              <option value="1">1</option>
              <option value="2">2</option>
              <option value="3">3</option>
              <option value="4">4</option>
            </select>

            <input
              placeholder="Phone number"
              className="login-input"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
            />

            {errors.phone && <div style={{ color: 'crimson', fontSize: 13, marginTop: -8, marginBottom: 8 }}>{errors.phone}</div>}

            <input
              placeholder="Address"
              className="login-input"
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
            />
          </>
        )}

        {/* Staff specific fields */}
        {form.role === 'staff' && (
          <>
            <label style={{ fontSize: 12, color: '#475569', marginBottom: 6 }}>Department</label>
            <select
              className="login-input"
              value={form.department}
              onChange={(e) => handleChange('department', e.target.value)}
            >
              <option value="">Select department</option>
              {staffDepartments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>

            <input
              placeholder="Contact number"
              className="login-input"
              value={form.contact}
              onChange={(e) => handleChange('contact', e.target.value)}
            />
            {errors.contact && <div style={{ color: 'crimson', fontSize: 13, marginTop: -8, marginBottom: 8 }}>{errors.contact}</div>}
          </>
        )}
        <input
          type="password"
          placeholder="Password"
          className="login-input"
          value={form.password}
          onChange={(e) => handleChange('password', e.target.value)}
        />
        {/* invite code not required for staff - removed */}

        <button type="submit" className="login-button" disabled={loading}>
          {loading ? 'Registering...' : 'Register'}
        </button>

        <div className="login-footer">
          <div style={{ marginTop: 8 }}>
            Have an account? <Link to="/login" className="text-blue-600">Login</Link>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Register;
