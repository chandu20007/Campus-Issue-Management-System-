import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import RaiseComplaint from './pages/RaiseComplaint';
import ComplaintDetails from './pages/ComplaintDetails';
import ComplaintListPage from './pages/ComplaintListPage';
import Feedback from './pages/Feedback';
import Support from './pages/Support';
import Progress from './pages/Progress';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, info: null };
  }
  static getDerivedStateFromError(err) {
    return { error: err };
  }
  componentDidCatch(error, info) {
    console.error('ErrorBoundary caught', error, info);
    this.setState({ error, info });
  }
  componentDidUpdate(prevProps) {
    // If the location (route) changes, clear any previously captured error so
    // navigation can render the new route instead of showing the stale error UI.
    if (this.props.locationKey && prevProps.locationKey !== this.props.locationKey) {
      this.setState({ error: null, info: null });
    }
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24 }}>
          <h2>Something went wrong rendering this page</h2>
          <pre style={{ whiteSpace: 'pre-wrap', background: '#fee', padding: 12 }}>{String(this.state.error && this.state.error.toString())}</pre>
          <details style={{ whiteSpace: 'pre-wrap' }}>{this.state.info?.componentStack}</details>
          <button onClick={() => this.setState({ error: null, info: null })}>Dismiss</button>
        </div>
      );
    }
    return this.props.children;
  }
}

const PrivateRoute = ({ children }) => {
  const { isAuthenticated, authChecked } = useAuth();
  // While auth is being checked (app startup/refresh), don't redirect — render nothing or a loader.
  if (!authChecked) return null;
  return isAuthenticated ? children : <Navigate to="/login" />;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
  <Route path="/forgot-password" element={<ForgotPassword />} />
  <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/" element={<Home />} />
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/raise"
        element={
          <PrivateRoute>
            <RaiseComplaint />
          </PrivateRoute>
        }
      />
      
      <Route
        path="/feedback"
        element={
          <PrivateRoute>
            <Feedback />
          </PrivateRoute>
        }
      />
      <Route
        path="/support"
        element={
          <PrivateRoute>
            <Support />
          </PrivateRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        }
      />
      <Route
        path="/progress"
        element={
          <PrivateRoute>
            <Progress />
          </PrivateRoute>
        }
      />
      <Route
        path="/complaints"
        element={
          <PrivateRoute>
            <ComplaintListPage />
          </PrivateRoute>
        }
      />
      <Route
        path="/complaints/:id"
        element={
          <PrivateRoute>
            <ComplaintDetails />
          </PrivateRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
}

function App() {
  // We need to access the current location to reset the ErrorBoundary when the
  // route changes. To do that we render a small inner component that uses
  // the `useLocation` hook (which must be used inside a Router).
  const Inner = () => {
    const location = useLocation();
    return (
      <div className="app-root">
        <Navbar />
        <main className="app-content">
          <ErrorBoundary locationKey={location.pathname}>
            <AppRoutes />
          </ErrorBoundary>
        </main>
        <footer className="site-footer">
          <div>
            © {new Date().getFullYear()} Campus Issue Management System. All rights reserved.
          </div>
        </footer>
      </div>
    );
  };

  return (
    <BrowserRouter>
      <AuthProvider>
        <Inner />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
