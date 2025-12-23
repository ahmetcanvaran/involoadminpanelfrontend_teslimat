import React, { useState, useEffect, useRef } from 'react';
import { Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { authAPI } from '../services/api';

const EmailVerification = () => {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const inputRefs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || '';
  const fromRegistration = location.state?.fromRegistration || false;

  // Redirect if no email provided
  useEffect(() => {
    if (!email) {
      navigate('/login');
    }
  }, [email, navigate]);

  // Cooldown timer
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  // Show initial message if coming from registration
  useEffect(() => {
    if (fromRegistration) {
      setSuccessMessage('Registration successful! Please check your email for the verification code.');
    }
  }, [fromRegistration]);

  const handleCodeChange = (index, value) => {
    // Only allow digits
    if (value && !/^\d$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    // Handle backspace
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData) {
      const newCode = [...code];
      for (let i = 0; i < pastedData.length; i++) {
        newCode[i] = pastedData[i];
      }
      setCode(newCode);
      // Focus the next empty input or the last one
      const nextEmptyIndex = newCode.findIndex(c => !c);
      inputRefs.current[nextEmptyIndex !== -1 ? nextEmptyIndex : 5]?.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const verificationCode = code.join('');
    if (verificationCode.length !== 6) {
      setError('Please enter the complete 6-digit code.');
      return;
    }

    setLoading(true);

    try {
      const result = await authAPI.verifyEmail(email, verificationCode);

      if (result.success) {
        navigate('/login', {
          state: {
            message: 'Email verified successfully! You can now sign in.',
            username: email
          }
        });
      } else {
        setError(result.message || 'Verification failed. Please try again.');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Verification failed. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;

    setError('');
    setSuccessMessage('');
    setResendLoading(true);

    try {
      const result = await authAPI.resendVerification(email);

      if (result.success) {
        setSuccessMessage('A new verification code has been sent to your email.');
        setCooldown(60);
        // Clear the code inputs
        setCode(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      } else {
        setError(result.message || 'Failed to resend code. Please try again.');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to resend code. Please try again.';
      setError(errorMessage);
    } finally {
      setResendLoading(false);
    }
  };

  const isCodeComplete = code.every(digit => digit !== '');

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

        {/* Verification Form Section */}
        <Card className="login-card">
          <Card.Body className="p-5">
            <div className="text-center mb-4">
              <div className="mb-3">
                <i className="bi bi-envelope-check" style={{ fontSize: '3rem', color: '#3D2589' }}></i>
              </div>
              <h2 className="mb-2">Verify Your Email</h2>
              <p className="text-muted">
                We've sent a 6-digit verification code to<br />
                <strong>{email}</strong>
              </p>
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
              <Form.Group className="mb-4">
                <Form.Label className="text-center w-100">Enter Verification Code</Form.Label>
                <div className="d-flex justify-content-center gap-2" onPaste={handlePaste}>
                  {code.map((digit, index) => (
                    <Form.Control
                      key={index}
                      ref={el => inputRefs.current[index] = el}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleCodeChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      disabled={loading}
                      className="text-center"
                      style={{
                        width: '50px',
                        height: '55px',
                        fontSize: '1.5rem',
                        fontWeight: 'bold'
                      }}
                    />
                  ))}
                </div>
              </Form.Group>

              <Button
                type="submit"
                className="login-btn-primary w-100"
                size="lg"
                disabled={loading || !isCodeComplete}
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
                    Verifying...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check-circle me-2"></i>
                    Verify Email
                  </>
                )}
              </Button>
            </Form>

            <div className="text-center mt-4">
              <p className="text-muted mb-2">Didn't receive the code?</p>
              <Button
                variant="link"
                onClick={handleResend}
                disabled={resendLoading || cooldown > 0}
                style={{ color: '#3D2589', textDecoration: 'none', fontWeight: '500' }}
              >
                {resendLoading ? (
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
                ) : cooldown > 0 ? (
                  `Resend code in ${cooldown}s`
                ) : (
                  'Resend verification code'
                )}
              </Button>
            </div>

            <div className="text-center mt-3">
              <small className="text-muted">
                <Link to="/login" style={{ color: '#3D2589', textDecoration: 'none' }}>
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

export default EmailVerification;
