import React, { useState } from 'react';
import { Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    full_name: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});

  const { register } = useAuth();
  const navigate = useNavigate();

  // Validation functions
  const validateUsername = (username) => {
    if (username.length < 3) return 'Username must be at least 3 characters';
    if (username.length > 50) return 'Username must be at most 50 characters';
    if (!/^[a-zA-Z0-9_]+$/.test(username)) return 'Username can only contain letters, numbers, and underscores';
    return '';
  };

  const validateEmail = (email) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Please enter a valid email address';
    return '';
  };

  const validatePassword = (password) => {
    if (password.length < 8) return 'Password must be at least 8 characters';
    if (password.length > 100) return 'Password must be at most 100 characters';
    if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
    if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter';
    if (!/[0-9]/.test(password)) return 'Password must contain at least one number';
    return '';
  };

  const validateFullName = (name) => {
    if (name.length < 2) return 'Full name must be at least 2 characters';
    if (name.length > 100) return 'Full name must be at most 100 characters';
    return '';
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Clear validation error for this field
    setFieldErrors(prev => ({
      ...prev,
      [name]: ''
    }));

    // Real-time validation
    let error = '';
    switch (name) {
      case 'username':
        error = validateUsername(value);
        break;
      case 'email':
        error = validateEmail(value);
        break;
      case 'password':
        error = validatePassword(value);
        break;
      case 'full_name':
        error = validateFullName(value);
        break;
      default:
        break;
    }

    if (error) {
      setFieldErrors(prev => ({
        ...prev,
        [name]: error
      }));
    }
  };

  const validateForm = () => {
    const errors = {
      username: validateUsername(formData.username),
      email: validateEmail(formData.email),
      password: validatePassword(formData.password),
      full_name: validateFullName(formData.full_name)
    };

    setFieldErrors(errors);
    return !Object.values(errors).some(error => error !== '');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setValidationErrors({});

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const result = await register(formData);

      if (result.success) {
        if (result.autoLogin) {
          // Auto-login succeeded, redirect based on role
          if (result.user?.role === 'influencer_creator') {
            navigate('/profile');
          } else {
            navigate('/dashboard');
          }
        } else {
          // Registration successful, redirect to email verification
          navigate('/verify-email', {
            state: {
              email: formData.email,
              fromRegistration: true
            }
          });
        }
      } else {
        setError(result.error);
        if (result.validationErrors) {
          setValidationErrors(result.validationErrors);
        }
      }
    } catch (err) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = () => {
    return formData.username && formData.email && formData.password && formData.full_name &&
           !Object.values(fieldErrors).some(error => error !== '');
  };

  return (
    <div className="register-container">
      <div className="register-overlay">
        {/* Splash Image Section */}
        <div className="register-splash-container">
          <img
            src="/images/involo_splash_screen.png"
            alt="Involo"
            className="register-splash-image"
          />
        </div>

        {/* Registration Form Section */}
        <Card className="register-card">
          <Card.Body className="p-5">
            <div className="text-center mb-4">
              <h2 className="mb-2">Create Your Account</h2>
              <p className="text-muted">Join Involo as an Influencer/Creator</p>
            </div>

              {error && (
                <Alert variant="danger" dismissible onClose={() => setError('')}>
                  {error}
                </Alert>
              )}

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>Username</Form.Label>
                  <Form.Control
                    type="text"
                    name="username"
                    placeholder="Enter username"
                    value={formData.username}
                    onChange={handleChange}
                    required
                    disabled={loading}
                    isInvalid={!!(fieldErrors.username || validationErrors.username)}
                  />
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.username || validationErrors.username?.[0]}
                  </Form.Control.Feedback>
                  <Form.Text className="text-muted">
                    3-50 characters, letters, numbers, and underscores only
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    placeholder="Enter email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    disabled={loading}
                    isInvalid={!!(fieldErrors.email || validationErrors.email)}
                  />
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.email || validationErrors.email?.[0]}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Full Name</Form.Label>
                  <Form.Control
                    type="text"
                    name="full_name"
                    placeholder="Enter full name"
                    value={formData.full_name}
                    onChange={handleChange}
                    required
                    disabled={loading}
                    isInvalid={!!(fieldErrors.full_name || validationErrors.full_name)}
                  />
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.full_name || validationErrors.full_name?.[0]}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label>Password</Form.Label>
                  <Form.Control
                    type="password"
                    name="password"
                    placeholder="Enter password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    disabled={loading}
                    isInvalid={!!(fieldErrors.password || validationErrors.password)}
                  />
                  <Form.Control.Feedback type="invalid">
                    {fieldErrors.password || validationErrors.password?.[0]}
                  </Form.Control.Feedback>
                  <Form.Text className="text-muted">
                    Min 8 characters, must include uppercase, lowercase, and number
                  </Form.Text>
                </Form.Group>

                <Button
                  type="submit"
                  className="register-btn-primary w-100"
                  size="lg"
                  disabled={loading || !isFormValid()}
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
                      Creating account...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-person-plus me-2"></i>
                      Create Account
                    </>
                  )}
                </Button>
              </Form>

              <div className="text-center mt-4">
                <small className="text-muted">
                  Already have an account?{' '}
                  <Link to="/login" style={{ color: '#3D2589', textDecoration: 'none', fontWeight: '500' }}>
                    Sign in here
                  </Link>
                </small>
              </div>
          </Card.Body>
        </Card>
      </div>
    </div>
  );
};

export default Register;
