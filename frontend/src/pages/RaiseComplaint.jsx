import React, { useEffect } from 'react';
import ComplaintForm from '../components/ComplaintForm';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const RaiseComplaint = () => {
  const { user } = useAuth();
  const role = user?.role || null;
  const navigate = useNavigate();

  useEffect(() => {
    if (role === 'staff') {
      // Staff should not access this page — redirect to dashboard
      navigate('/');
    }
  }, [role, navigate]);

  return (
    <>
      <div className="app-container raise-page" style={{ paddingTop: 24 }}>
        <div style={{ width: '100%', maxWidth: 680 }}>
          <div className="raise-form-card">
            <ComplaintForm onSubmitted={() => { /* optional callback */ }} />
          </div>
        </div>
      </div>
    </>
  );
};

export default RaiseComplaint;
