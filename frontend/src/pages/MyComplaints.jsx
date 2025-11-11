import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// This page has been removed in favor of the All Complaints view.
// Keep a small redirect so any incoming links go to /complaints.
const MyComplaints = () => {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/complaints', { replace: true });
  }, [navigate]);
  return null;
};

export default MyComplaints;
