import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getDeviceInfo } from '../services/api';

const Login = () => {
  const [formData, setFormData] = useState({
    username_or_email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Check for success message from registration
  useEffect(() => {
    if (location.state?.message) {
      setSuccessMessage(location.state.message);
      if (location.state?.username) {
        setFormData(prev => ({
          ...prev,
          username_or_email: location.state.username
        }));
      }
      // Clear the state
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Prepare login data with device info
      const loginData = {
        ...formData,
        ...getDeviceInfo()
      };

      console.log('Login Data:', loginData); // Debugging line

      const result = await login(loginData);
      if (result.success) {
        // Redirect based on user role
        if (result.user?.role === 'influencer_creator') {
          navigate('/profile');
        } else {
          navigate('/dashboard');
        }
      } else {
        // Check if email is not verified
        if (result.errorCode === 'EMAIL_NOT_VERIFIED') {
          navigate('/verify-email', {
            state: {
              email: formData.username_or_email,
              fromRegistration: false
            }
          });
        } else {
          setError(result.error);
        }
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-overlay">
        {/* Splash Image Section */}
        <div className="login-splash-container">
          <img
            src="/images/involo_splash_screen.png"
            alt="Involo"
            className="login-splash-image"
          />
        </div>

        {/* Login Form Section */}
        <Card className="login-card">
          <Card.Body className="p-5">
            <div className="text-center mb-4">
              <h2 className="mb-2">Welcome Back</h2>
              <p className="text-muted">Sign in to continue to Involo</p>
            </div>

            {successMessage && (
              <Alert variant="success" dismissible onClose={() => setSuccessMessage('')}>
                {successMessage}
              </Alert>
            )}

            {error && (
              <Alert variant="danger" dismissible onClose={() => setError('')}>
                {error}
              </Alert>
            )}

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3">
              <Form.Label>Username or Email</Form.Label>
              <Form.Control
                type="text"
                name="username_or_email"
                placeholder="Enter username or email"
                value={formData.username_or_email}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Password</Form.Label>
              <Form.Control
                type="password"
                name="password"
                placeholder="Enter password"
                value={formData.password}
                onChange={handleChange}
                required
                disabled={loading}
              />
            </Form.Group>

            <div className="text-end mb-4">
              <Link
                to="/forgot-password"
                style={{ color: '#3D2589', textDecoration: 'none', fontSize: '0.875rem' }}
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              className="login-btn-primary w-100"
              size="lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner
                    as="span"
                    animation="border"
                    size="sm"
                    role="status"
                    aria-hidden="true"
                    className="me-2"
                  />
                  Signing in...
                </>
              ) : (
                <>
                  <i className="bi bi-box-arrow-in-right me-2"></i>
                  Sign In
                </>
              )}
            </Button>
          </Form>

          <div className="text-center mt-4">
            <small className="text-muted">
              Don't have an account?{' '}
              <Link to="/register" style={{ color: '#3D2589', textDecoration: 'none', fontWeight: '500' }}>
                Register here
              </Link>
            </small>
          </div>
          </Card.Body>
        </Card>
      </div>
    </div>
  );
};

export default Login;