import React, { useState, useEffect, useRef } from 'react';
import { Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { authAPI } from '../services/api';

const ResetPassword = () => {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [cooldown, setCooldown] = useState(0);
  const [success, setSuccess] = useState(false);

  const inputRefs = useRef([]);
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || '';

  // Redirect if no email provided
  useEffect(() => {
    if (!email) {
      navigate('/forgot-password');
    }
  }, [email, navigate]);

  // Cooldown timer
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleCodeChange = (index, value) => {
    if (value && !/^\d$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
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
      const nextEmptyIndex = newCode.findIndex(c => !c);
      inputRefs.current[nextEmptyIndex !== -1 ? nextEmptyIndex : 5]?.focus();
    }
  };

  const validatePassword = (password) => {
    const errors = [];
    if (password.length < 8) errors.push('At least 8 characters');
    if (!/[A-Z]/.test(password)) errors.push('One uppercase letter');
    if (!/[a-z]/.test(password)) errors.push('One lowercase letter');
    if (!/[0-9]/.test(password)) errors.push('One number');
    return errors;
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    setNewPassword(value);

    const errors = validatePassword(value);
    if (errors.length > 0) {
      setFieldErrors(prev => ({ ...prev, password: `Missing: ${errors.join(', ')}` }));
    } else {
      setFieldErrors(prev => ({ ...prev, password: null }));
    }
  };

  const handleConfirmPasswordChange = (e) => {
    const value = e.target.value;
    setConfirmPassword(value);

    if (value && value !== newPassword) {
      setFieldErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
    } else {
      setFieldErrors(prev => ({ ...prev, confirmPassword: null }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const verificationCode = code.join('');
    if (verificationCode.length !== 6) {
      setError('Please enter the complete 6-digit code.');
      return;
    }

    const passwordErrors = validatePassword(newPassword);
    if (passwordErrors.length > 0) {
      setFieldErrors(prev => ({ ...prev, password: `Missing: ${passwordErrors.join(', ')}` }));
      return;
    }

    if (newPassword !== confirmPassword) {
      setFieldErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
      return;
    }

    setLoading(true);

    try {
      const result = await authAPI.resetPassword(email, verificationCode, newPassword);

      if (result.status === 'success' || result.data?.success) {
        setSuccess(true);
        setTimeout(() => {
          navigate('/login', {
            state: {
              message: 'Password reset successfully! Please sign in with your new password.',
              username: email
            }
          });
        }, 2000);
      } else {
        setError(result.message || 'Password reset failed. Please try again.');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Password reset failed. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;

    setError('');
    setResendLoading(true);

    try {
      await authAPI.forgotPassword(email);
      setCooldown(60);
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      if (err.response?.status === 429) {
        setError(err.response?.data?.message || 'Please wait before requesting another code.');
      } else {
        setCooldown(60);
      }
    } finally {
      setResendLoading(false);
    }
  };

  const isCodeComplete = code.every(digit => digit !== '');
  const isFormValid = isCodeComplete && newPassword && confirmPassword &&
                      !fieldErrors.password && !fieldErrors.confirmPassword;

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

        {/* Reset Password Form Section */}
        <Card className="login-card">
          <Card.Body className="p-5">
            <div className="text-center mb-4">
              <div className="mb-3">
                <i className="bi bi-shield-lock" style={{ fontSize: '3rem', color: '#3D2589' }}></i>
              </div>
              <h2 className="mb-2">Reset Password</h2>
              <p className="text-muted">
                Enter the 6-digit code sent to<br />
                <strong>{email}</strong>
              </p>
            </div>

            {success ? (
              <Alert variant="success">
                <i className="bi bi-check-circle me-2"></i>
                Password reset successfully! Redirecting to login...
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
                <Form.Label className="text-center w-100">Verification Code</Form.Label>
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

              <Form.Group className="mb-3">
                <Form.Label>New Password</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Enter new password"
                  value={newPassword}
                  onChange={handlePasswordChange}
                  disabled={loading}
                  isInvalid={!!fieldErrors.password}
                />
                <Form.Control.Feedback type="invalid">
                  {fieldErrors.password}
                </Form.Control.Feedback>
                <Form.Text className="text-muted">
                  Min 8 characters, uppercase, lowercase, and number required
                </Form.Text>
              </Form.Group>

              <Form.Group className="mb-4">
                <Form.Label>Confirm Password</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={handleConfirmPasswordChange}
                  disabled={loading}
                  isInvalid={!!fieldErrors.confirmPassword}
                />
                <Form.Control.Feedback type="invalid">
                  {fieldErrors.confirmPassword}
                </Form.Control.Feedback>
              </Form.Group>

              <Button
                type="submit"
                className="login-btn-primary w-100"
                size="lg"
                disabled={loading || !isFormValid}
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
                    Resetting...
                  </>
                ) : (
                  <>
                    <i className="bi bi-check-circle me-2"></i>
                    Reset Password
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
                  'Resend code'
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
            </>
            )}
          </Card.Body>
        </Card>
      </div>
    </div>
  );
};

export default ResetPassword;
