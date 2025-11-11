import React from 'react';
import Navbar from '../components/Navbar';

const Application = () => {
  return (
    <>
      <Navbar />
      <div className="app-container" style={{ paddingTop: 24 }}>
        <h1>Application</h1>
        <p>This is the application page. It will contain application-specific content.</p>
      </div>
    </>
  );
};

export default Application;
