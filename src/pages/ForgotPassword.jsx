import React, { useState } from 'react';
import { Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../services/api';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const navigate = useNavigate();

  const validateEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      await authAPI.forgotPassword(email);
      // Always navigate to reset page (API always returns success for security)
      setSubmitted(true);
      setTimeout(() => {
        navigate('/reset-password', {
          state: { email }
        });
      }, 2000);
    } catch (err) {
      // Handle rate limiting
      if (err.response?.status === 429) {
        setError(err.response?.data?.message || 'Please wait before requesting another code.');
      } else {
        // For security, we still proceed even on error
        setSubmitted(true);
        setTimeout(() => {
          navigate('/reset-password', {
            state: { email }
          });
        }, 2000);
      }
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

        {/* Forgot Password Form Section */}
        <Card className="login-card">
          <Card.Body className="p-5">
            <div className="text-center mb-4">
              <div className="mb-3">
                <i className="bi bi-key" style={{ fontSize: '3rem', color: '#3D2589' }}></i>
              </div>
              <h2 className="mb-2">Forgot Password?</h2>
              <p className="text-muted">
                Enter your email address and we'll send you a code to reset your password.
              </p>
            </div>

            {submitted ? (
              <Alert variant="success">
                <i className="bi bi-check-circle me-2"></i>
                If an account exists with this email, a password reset code has been sent. Redirecting...
              </Alert>
            ) : (
              <>
                {error && (
                  <Alert variant="danger" dismissible onClose={() => setError('')}>
                    {error}
                  </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                  <Form.Group className="mb-4">
                    <Form.Label>Email Address</Form.Label>
                    <Form.Control
                      type="email"
                      placeholder="Enter your email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loading}
                    />
                  </Form.Group>

                  <Button
                    type="submit"
                    className="login-btn-primary w-100"
                    size="lg"
                    disabled={loading || !email}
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
                        Sending...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-envelope me-2"></i>
                        Send Reset Code
                      </>
                    )}
                  </Button>
                </Form>
              </>
            )}

            <div className="text-center mt-4">
              <small className="text-muted">
                Remember your password?{' '}
                <Link to="/login" style={{ color: '#3D2589', textDecoration: 'none', fontWeight: '500' }}>
                  Back to Sign In
                </Link>
              </small>
            </div>
          </Card.Body>
        </Card>
      </div>
    </div>
  );
};

export default ForgotPassword;
