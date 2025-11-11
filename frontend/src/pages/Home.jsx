import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Home = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const role = user?.role || null;
  useEffect(() => {
    // Simple and performant parallax scroll effect
    const prefersReduce =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduce) return;

    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const sc = window.scrollY;
          const layers = document.querySelectorAll('.parallax-layer');
          layers.forEach((l, i) => {
            const depth = (i + 1) * 0.015; // gentle depth factor
            l.style.transform = `translateY(${sc * depth}px)`;
          });
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section className="home-hero">
      {/* Background layers for soft parallax effect */}
      <div className="parallax-layer hero-bg-layer" aria-hidden="true"></div>
      <div className="parallax-layer hero-blur-layer" aria-hidden="true"></div>
      <div className="parallax-layer hero-overlay-layer" aria-hidden="true"></div>

      <div className="app-container hero-inner">
        <div className="hero-copy">
          <h1 className="home-title">
            Welcome to <br /> Campus Complaint System
          </h1>
          <p className="home-sub">
            Easily submit, track, and resolve campus issues — all in one
            platform built to empower students and staff.
          </p>
          {/* Raise Complaint button (medium) */}
          <div style={{ marginTop: '1.4rem' }}>
            {/* Hide Raise Complaint CTA for staff users */}
            {role !== 'staff' && (
              <button
                className="btn-primary medium"
                onClick={() => navigate('/raise')}
              >
                Raise Complaint
              </button>
            )}
          </div>
        </div>
      </div>

      {/* About / Overview section below hero */}
      <div className="home-bottom-panel app-container">
        <h2 style={{ marginBottom: '1rem', color: '#182848' }}>About the Platform</h2>
        <p>
          The <strong>Campus Complaint System</strong> is a digital solution designed to make campus
          life smoother and more efficient. It enables students and faculty to
          raise, monitor, and resolve complaints in a transparent and
          accountable way. Whether it’s maintenance, academic, or
          administrative — your voice matters here.
        </p>
      </div>
    </section>
  );
};

export default Home;
