import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ComplaintForm from '../components/ComplaintForm';
import { useAuth } from '../context/AuthContext';
import ComplaintList from '../components/ComplaintList';
import API from '../services/api';
import { Toaster } from 'react-hot-toast';

const Dashboard = () => {
  const [refresh, setRefresh] = React.useState(false);
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  const handleRefresh = () => setRefresh(!refresh);

  useEffect(() => {
    let mounted = true;
    const fetch = async () => {
      try {
        setLoading(true);
        const { data } = await API.get('/complaints/all');
        if (!mounted) return;
        let items = data || [];
        // If staff, show only complaints for staff's department
        if (user?.role === 'staff' && user?.department) {
          items = items.filter((c) => (c.department || '').toLowerCase() === (user.department || '').toLowerCase());
        }
        setComplaints(items);
      } catch (err) {
        console.error('Failed to load complaints', err);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetch();
    return () => { mounted = false; };
  }, [refresh, user]);

  // compute stats
  const total = complaints.length;
  const pending = complaints.filter(c => c.status === 'Pending').length;
  const resolved = complaints.filter(c => c.status === 'Resolved').length;
  const avgResolution = '—';

  const recent = complaints.slice(0, 4);
  // filter state for mock card
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');

  const filteredRecent = recent.filter(c => {
    if (filterStatus !== 'All' && c.status !== filterStatus) return false;
    if (filterCategory !== 'All' && (c.department || '') !== filterCategory) return false;
    return true;
  });

  const { user } = useAuth();
  const role = user?.role || null;
  // compute sparkline data: counts per day for last 7 days
  const sparkData = (() => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      days.push(d.toISOString().slice(0,10));
    }
    const counts = days.map(day => complaints.filter(c => (c.created_at||'').slice(0,10) === day).length);
    return { days, counts };
  })();

  return (
    <>
      <Toaster />

      <section className="hero-section stripe-style">
        <div className="app-container hero-inner stripe-inner">
          <div className="hero-copy stripe-copy">
            <h1 className="hero-title">Streamline campus issue reporting</h1>
            <h1 className="hero-title accent">Resolve complaints faster</h1>
            <p className="hero-sub">Submit, track, and get transparent updates on campus issues — routed to the right team for faster resolution.</p>
            <div className="hero-cta">
              {/* Hide CTA for staff users */}
              {role !== 'staff' && (
                <button className="btn-primary large" onClick={() => { const el = document.getElementById('raise-form'); if (el) el.scrollIntoView({behavior:'smooth'}); }}>Raise New Complaint</button>
              )}
            </div>

            <div className="stats-row stripe-stats">
              <div className="stat-card">
                <div className="stat-value">{total}</div>
                <div className="stat-label">Total Complaints</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{pending}</div>
                <div className="stat-label">Pending</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{resolved}</div>
                <div className="stat-label">Resolved</div>
              </div>
              <div className="stat-card">
                <div className="stat-value">{avgResolution}</div>
                <div className="stat-label">Avg Resolution</div>
              </div>
            </div>
          </div>

          <div className="hero-mock">
            <div className="mock-card">
              <div className="mock-top">
                <div className="mock-title">Campus Dashboard</div>
                <div className="mock-balance">Active: <strong>{pending}</strong></div>
              </div>
              <div className="mock-body">
                <div>
                  {recent.length === 0 ? <div className="muted">No recent complaints</div> : (
                    recent.map(c => (
                      <div key={c._id} style={{padding:'10px 0', borderBottom:'1px solid #f1f5f9'}}>
                        <div style={{fontWeight:700}}>{c.title}</div>
                        <div style={{fontSize:12, color:'#64748b'}}>{c.department || '—'} • <span className={c.status==='Resolved' ? 'badge-green' : 'badge-yellow'} style={{padding:'2px 6px', borderRadius:6}}>{c.status}</span></div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="app-container main-grid">
        <section id="raise" className="main-left">
          {role === 'staff' ? (
            <div className="card p-6">
              <h3>Raise Complaint</h3>
              <p className="muted">Staff accounts cannot raise complaints. Use the <strong>All Complaints</strong> page to view and manage issues.</p>
            </div>
          ) : (
            <ComplaintForm onSubmitted={handleRefresh} />
          )}
        </section>

        <section className="full-width">
          <div className="card p-6">
            <h3>About</h3>
            <p>This platform helps students and staff report campus issues and get them resolved quickly. Complaints are routed to the responsible department, tracked transparently, and updated until resolved.</p>
          </div>

          <div className="card p-4 mt-4">
            <h3>Your Complaints</h3>
            <ComplaintList key={refresh} />
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="app-container footer-inner">
          <div>© {new Date().getFullYear()} Campus Complaint System</div>
          <div>Contact: support@campus.example</div>
        </div>
      </footer>
    </>
  );
};

export default Dashboard;
