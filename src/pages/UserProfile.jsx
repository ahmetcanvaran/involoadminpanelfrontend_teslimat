import React, { useState, useEffect, useRef } from 'react';
import { Container, Row, Col, Card, Form, Button, Alert, Badge, Spinner, Table, ProgressBar, Modal } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { userAPI, instagramAPI, authAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { buildInstagramOAuthUrl, generateStateToken, parseOAuthCallback } from '../config/instagram';
import {
  buildTikTokOAuthUrl,
  generateStateToken as generateTikTokStateToken,
  parseOAuthCallback as parseTikTokOAuthCallback
} from '../config/tiktok';
import {
  buildYouTubeOAuthUrl,
  generateStateToken as generateYouTubeStateToken
} from '../config/youtube';

const UserProfile = () => {
  const { user, isInfluencer } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: ''
  });
  const [formErrors, setFormErrors] = useState({});
  const [instagramConnection, setInstagramConnection] = useState(null);
  const [isLoadingConnection, setIsLoadingConnection] = useState(false);
  const [instagramUsername, setInstagramUsername] = useState(null);
  const [isSubmittingAnalysis, setIsSubmittingAnalysis] = useState(false);

  // Instagram analysis status states
  const [analysisStatus, setAnalysisStatus] = useState(null);
  const [analysisData, setAnalysisData] = useState(null);
  const [isLoadingAnalysisStatus, setIsLoadingAnalysisStatus] = useState(false);
  const [analysisPollingInterval, setAnalysisPollingInterval] = useState(null);

  // Change Password states
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordStep, setPasswordStep] = useState('request'); // 'request', 'verify', 'success'
  const [passwordCode, setPasswordCode] = useState(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordCooldown, setPasswordCooldown] = useState(0);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState({});
  const passwordInputRefs = useRef([]);

  // TikTok connection states
  const [tiktokConnection, setTiktokConnection] = useState(null);
  const [isLoadingTiktokConnection, setIsLoadingTiktokConnection] = useState(false);
  const [tiktokUsername, setTiktokUsername] = useState(null);
  const [tiktokDisplayName, setTiktokDisplayName] = useState(null);

  useEffect(() => {
    fetchProfile();
    fetchInstagramConnection();
    fetchAnalysisStatus();
    fetchTikTokConnection();

    // Check OAuth callback if we're returning from Instagram or TikTok
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.has('code') || urlParams.has('error')) {
      const state = urlParams.get('state');
      // Determine if this is TikTok or Instagram callback based on stored state
      if (sessionStorage.getItem('tiktok_oauth_state') === state) {
        checkTikTokOAuthCallback();
      } else {
        checkOAuthCallback();
      }
    }
  }, []);

  // Cleanup polling interval on unmount
  useEffect(() => {
    return () => {
      if (analysisPollingInterval) {
        clearInterval(analysisPollingInterval);
      }
    };
  }, [analysisPollingInterval]);

  // Password cooldown timer
  useEffect(() => {
    if (passwordCooldown > 0) {
      const timer = setTimeout(() => setPasswordCooldown(passwordCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [passwordCooldown]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await userAPI.getProfile();

      if (response.status === 'success' && response.data?.user) {
        setProfile(response.data.user);
        setFormData({
          full_name: response.data.user.full_name || '',
          email: response.data.user.email || ''
        });
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('Error fetching profile:', err);
      setError(err.response?.data?.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const validateForm = () => {
    const errors = {};

    // Validate email
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Please enter a valid email address';
    }

    // Validate full name
    if (formData.full_name && formData.full_name.length < 2) {
      errors.full_name = 'Full name must be at least 2 characters';
    }
    if (formData.full_name && formData.full_name.length > 100) {
      errors.full_name = 'Full name must be less than 100 characters';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field when user types
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: null
      }));
    }
  };

  const handleSaveProfile = async () => {
    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);
      setError(null);
      setSuccess(null);

      const response = await userAPI.updateProfile(formData);

      if (response.status === 'success' && response.data?.user) {
        setProfile(response.data.user);
        setSuccess('Profile updated successfully');
        setIsEditing(false);
      } else {
        throw new Error('Failed to update profile');
      }
    } catch (err) {
      console.error('Error updating profile:', err);

      // Handle specific error cases
      if (err.response?.status === 409) {
        setFormErrors({ email: 'Email already in use' });
        setError('Email already in use');
      } else if (err.response?.status === 400 && err.response?.data?.errors) {
        // Handle validation errors from backend
        const backendErrors = {};
        Object.keys(err.response.data.errors).forEach(field => {
          backendErrors[field] = err.response.data.errors[field][0];
        });
        setFormErrors(backendErrors);
        setError('Please fix the validation errors');
      } else {
        setError(err.response?.data?.message || 'Failed to update profile');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setFormData({
      full_name: profile?.full_name || '',
      email: profile?.email || ''
    });
    setFormErrors({});
    setError(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  const fetchInstagramConnection = async () => {
    try {
      setIsLoadingConnection(true);
      const response = await userAPI.getLatestInstagramToken();

      if (response.status === 'success' && response.data?.token) {
        setInstagramConnection(response.data.token);
        // Extract username from the token or connection data if available
        if (response.data.instagram_username) {
          setInstagramUsername(response.data.instagram_username);
        }
      }
    } catch (err) {
      // 404 is expected when no token exists - not an error
      if (err.response?.status !== 404) {
        console.error('Error fetching Instagram connection:', err);
      }
      setInstagramConnection(null);
    } finally {
      setIsLoadingConnection(false);
    }
  };

  const checkOAuthCallback = async () => {
    // Check if we're returning from Instagram OAuth
    const urlParams = new URLSearchParams(window.location.search);

    // Exit early if no OAuth parameters present
    if (!urlParams.has('code') && !urlParams.has('error')) {
      return;
    }

    const result = parseOAuthCallback(urlParams);

    if (result.success && result.code) {
      // We have an authorization code
      // The backend should have already processed this, so just fetch the connection
      setSuccess('Instagram connected successfully! Loading connection details...');

      // Fetch the updated Instagram connection
      await fetchInstagramConnection();

      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (result.error) {
      // OAuth was cancelled or errored
      setError(`Instagram login failed: ${result.errorDescription || result.error}`);
      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  };

  const handleInstagramConnect = async () => {
    try {
      // Generate JWT state token with user_id and platform
      const state = await generateStateToken(profile.user_id);

      // Store state in sessionStorage for validation after redirect
      sessionStorage.setItem('instagram_oauth_state', state);

      const oauthUrl = buildInstagramOAuthUrl(state);
      window.location.href = oauthUrl;
    } catch (error) {
      console.error('Error initiating Instagram OAuth:', error);
      setError('Failed to initiate Instagram connection. Please try again.');
    }
  };

  const handleInstagramDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect your Instagram account?')) {
      return;
    }

    try {
      setIsLoadingConnection(true);
      const response = await userAPI.revokeOAuthToken('instagram');

      if (response.status === 'success') {
        setSuccess('Instagram account disconnected successfully');
        setInstagramConnection(null);
        setInstagramUsername(null);
      }
    } catch (err) {
      console.error('Error disconnecting Instagram:', err);
      setError(err.response?.data?.message || 'Failed to disconnect Instagram account');
    } finally {
      setIsLoadingConnection(false);
    }
  };

  // TikTok Connection Functions
  const fetchTikTokConnection = async () => {
    try {
      setIsLoadingTiktokConnection(true);
      const response = await userAPI.getLatestTikTokToken();

      if (response.status === 'success' && response.data?.token) {
        setTiktokConnection(response.data.token);
        // Extract username and display name from the token data if available
        if (response.data.tiktok_username) {
          setTiktokUsername(response.data.tiktok_username);
        }
        if (response.data.tiktok_display_name) {
          setTiktokDisplayName(response.data.tiktok_display_name);
        }
      }
    } catch (err) {
      // 404 is expected when no token exists - not an error
      if (err.response?.status !== 404) {
        console.error('Error fetching TikTok connection:', err);
      }
      setTiktokConnection(null);
    } finally {
      setIsLoadingTiktokConnection(false);
    }
  };

  const checkTikTokOAuthCallback = async () => {
    // Check if we're returning from TikTok OAuth
    const urlParams = new URLSearchParams(window.location.search);

    // Exit early if no OAuth parameters present
    if (!urlParams.has('code') && !urlParams.has('error')) {
      return;
    }

    const result = parseTikTokOAuthCallback(urlParams);

    if (result.success && result.code) {
      // We have an authorization code
      // The backend should have already processed this, so just fetch the connection
      setSuccess('TikTok connected successfully! Loading connection details...');

      // Fetch the updated TikTok connection
      await fetchTikTokConnection();

      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
      // Clear stored state
      sessionStorage.removeItem('tiktok_oauth_state');
    } else if (result.error) {
      // OAuth was cancelled or errored
      setError(`TikTok login failed: ${result.errorDescription || result.error}`);
      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
      // Clear stored state
      sessionStorage.removeItem('tiktok_oauth_state');
    }
  };

  const handleTikTokConnect = async () => {
    try {
      // Generate JWT state token with user_id and platform
      const state = await generateTikTokStateToken(profile.user_id);

      // Store state in sessionStorage for validation after redirect
      sessionStorage.setItem('tiktok_oauth_state', state);

      const oauthUrl = buildTikTokOAuthUrl(state);
      window.location.href = oauthUrl;
    } catch (error) {
      console.error('Error initiating TikTok OAuth:', error);
      setError('Failed to initiate TikTok connection. Please try again.');
    }
  };

  const handleTikTokDisconnect = async () => {
    if (!window.confirm('Are you sure you want to disconnect your TikTok account?')) {
      return;
    }

    try {
      setIsLoadingTiktokConnection(true);
      const response = await userAPI.revokeOAuthToken('tiktok');

      if (response.status === 'success') {
        setSuccess('TikTok account disconnected successfully');
        setTiktokConnection(null);
        setTiktokUsername(null);
        setTiktokDisplayName(null);
      }
    } catch (err) {
      console.error('Error disconnecting TikTok:', err);
      setError(err.response?.data?.message || 'Failed to disconnect TikTok account');
    } finally {
      setIsLoadingTiktokConnection(false);
    }
  };

  // YouTube Connection Function
  const handleYouTubeConnect = async () => {
    try {
      // Generate JWT state token with user_id and platform
      const state = await generateYouTubeStateToken(profile.user_id);

      // Store state in sessionStorage (optional, for reference)
      sessionStorage.setItem('youtube_oauth_state', state);

      const oauthUrl = buildYouTubeOAuthUrl(state);
      window.location.href = oauthUrl;
    } catch (error) {
      console.error('Error initiating YouTube OAuth:', error);
      setError('Failed to initiate YouTube connection. Please try again.');
    }
  };

  const fetchAnalysisStatus = async () => {
    try {
      setIsLoadingAnalysisStatus(true);
      const response = await userAPI.getInstagramAnalysisStatus();
      console.log('Analysis status response:', response);

      if (response.data?.instagram_analysis) {
        const analysis = response.data.instagram_analysis;
        console.log('Analysis data:', analysis);

        // Set the analysis status
        setAnalysisStatus(analysis.analysis_status);

        // If analysis is completed, set the full data
        if (analysis.analysis_status === 'completed' && analysis.data) {
          console.log('Setting analysis data:', analysis.data);
          setAnalysisData(analysis.data);
          // Stop polling if we were polling
          if (analysisPollingInterval) {
            clearInterval(analysisPollingInterval);
            setAnalysisPollingInterval(null);
          }
        }
        // Start polling if analysis is in progress or queued
        else if (analysis.analysis_status === 'in_progress' || analysis.analysis_status === 'on_queue') {
          startPolling();
        }
        // Stop polling if there's an error
        else if (analysis.analysis_status === 'error') {
          if (analysisPollingInterval) {
            clearInterval(analysisPollingInterval);
            setAnalysisPollingInterval(null);
          }
        }
      } else {
        console.log('No analysis data found in response');
        // No analysis data available
        setAnalysisStatus(null);
        setAnalysisData(null);
      }
    } catch (err) {
      console.error('Error fetching analysis status:', err);
      // Don't show error for 404 (no OAuth token) - this is expected
      if (err.response?.status !== 404) {
        console.error('Failed to fetch analysis status');
      }
    } finally {
      setIsLoadingAnalysisStatus(false);
    }
  };

  const startPolling = () => {
    // Don't start a new interval if one already exists
    if (analysisPollingInterval) return;

    const interval = setInterval(() => {
      fetchAnalysisStatus();
    }, 10000); // Poll every 10 seconds

    setAnalysisPollingInterval(interval);
  };

  const handleStartAnalysis = async () => {
    if (!instagramConnection) {
      setError('No Instagram account connected. Please connect your Instagram account first.');
      return;
    }

    try {
      setIsSubmittingAnalysis(true);
      setError(null);
      setSuccess(null);

      // Prepare the data for analysis
      const analysisData = {
        requested_by: profile.user_id,
        is_owner: true,
        access_token: instagramConnection.access_token || instagramConnection.token_id, // Use token_id as fallback
        analysis_note: `Profile analysis for @${instagramUsername || profile.username}`
      };

      const response = await instagramAPI.addOAuthToQueue(analysisData);

      if (response.status === 'success') {
        setSuccess(
          `Instagram analysis started successfully! ${response.message || 'Your profile is being analyzed.'}`
        );
        // Start fetching analysis status
        fetchAnalysisStatus();
      } else {
        setError(response.message || 'Failed to start Instagram analysis');
      }
    } catch (err) {
      console.error('Error starting Instagram analysis:', err);
      setError(
        err.response?.data?.message ||
        'Failed to start Instagram analysis. Please try again later.'
      );
    } finally {
      setIsSubmittingAnalysis(false);
    }
  };


  const getAnalysisStatusBadge = (status) => {
    switch (status) {
      case 'on_queue':
        return { variant: 'warning', text: 'Queued', icon: 'bi-clock-history' };
      case 'in_progress':
        return { variant: 'info', text: 'In Progress', icon: 'bi-gear-wide-connected' };
      case 'completed':
        return { variant: 'success', text: 'Completed', icon: 'bi-check-circle-fill' };
      case 'error':
        return { variant: 'danger', text: 'Failed', icon: 'bi-x-circle-fill' };
      default:
        return { variant: 'secondary', text: 'Unknown', icon: 'bi-question-circle' };
    }
  };

  const getRoleBadgeVariant = (role) => {
    switch (role) {
      case 'super_admin':
        return 'danger';
      case 'admin':
        return 'primary';
      case 'influencer_creator':
        return 'success';
      case 'labeler':
        return 'info';
      default:
        return 'secondary';
    }
  };

  const getTierBadgeVariant = (tier) => {
    switch (tier) {
      case 'enterprise':
        return 'danger';
      case 'pro':
        return 'primary';
      case 'basic':
        return 'success';
      case 'free':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  // Password Change Functions
  const handleOpenPasswordModal = () => {
    setShowPasswordModal(true);
    setPasswordStep('request');
    setPasswordCode(['', '', '', '', '', '']);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setPasswordFieldErrors({});
  };

  const handleClosePasswordModal = () => {
    setShowPasswordModal(false);
    setPasswordStep('request');
    setPasswordCode(['', '', '', '', '', '']);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setPasswordFieldErrors({});
  };

  const handleRequestPasswordCode = async () => {
    setPasswordError('');
    setPasswordLoading(true);

    try {
      await authAPI.forgotPassword(profile.email);
      setPasswordStep('verify');
      setPasswordCooldown(60);
    } catch (err) {
      if (err.response?.status === 429) {
        setPasswordError(err.response?.data?.message || 'Please wait before requesting another code.');
      } else {
        // For security, proceed anyway
        setPasswordStep('verify');
        setPasswordCooldown(60);
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  const handlePasswordCodeChange = (index, value) => {
    if (value && !/^\d$/.test(value)) return;

    const newCode = [...passwordCode];
    newCode[index] = value;
    setPasswordCode(newCode);

    if (value && index < 5) {
      passwordInputRefs.current[index + 1]?.focus();
    }
  };

  const handlePasswordCodeKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !passwordCode[index] && index > 0) {
      passwordInputRefs.current[index - 1]?.focus();
    }
  };

  const handlePasswordCodePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData) {
      const newCode = [...passwordCode];
      for (let i = 0; i < pastedData.length; i++) {
        newCode[i] = pastedData[i];
      }
      setPasswordCode(newCode);
      const nextEmptyIndex = newCode.findIndex(c => !c);
      passwordInputRefs.current[nextEmptyIndex !== -1 ? nextEmptyIndex : 5]?.focus();
    }
  };

  const validateNewPassword = (password) => {
    const errors = [];
    if (password.length < 8) errors.push('At least 8 characters');
    if (!/[A-Z]/.test(password)) errors.push('One uppercase letter');
    if (!/[a-z]/.test(password)) errors.push('One lowercase letter');
    if (!/[0-9]/.test(password)) errors.push('One number');
    return errors;
  };

  const handleNewPasswordChange = (e) => {
    const value = e.target.value;
    setNewPassword(value);

    const errors = validateNewPassword(value);
    if (errors.length > 0) {
      setPasswordFieldErrors(prev => ({ ...prev, password: `Missing: ${errors.join(', ')}` }));
    } else {
      setPasswordFieldErrors(prev => ({ ...prev, password: null }));
    }
  };

  const handleConfirmPasswordChange = (e) => {
    const value = e.target.value;
    setConfirmPassword(value);

    if (value && value !== newPassword) {
      setPasswordFieldErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
    } else {
      setPasswordFieldErrors(prev => ({ ...prev, confirmPassword: null }));
    }
  };

  const handleResetPassword = async () => {
    setPasswordError('');

    const verificationCode = passwordCode.join('');
    if (verificationCode.length !== 6) {
      setPasswordError('Please enter the complete 6-digit code.');
      return;
    }

    const passwordErrors = validateNewPassword(newPassword);
    if (passwordErrors.length > 0) {
      setPasswordFieldErrors(prev => ({ ...prev, password: `Missing: ${passwordErrors.join(', ')}` }));
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFieldErrors(prev => ({ ...prev, confirmPassword: 'Passwords do not match' }));
      return;
    }

    setPasswordLoading(true);

    try {
      const result = await authAPI.resetPassword(profile.email, verificationCode, newPassword);

      if (result.success) {
        setPasswordStep('success');
      } else {
        setPasswordError(result.message || 'Password reset failed. Please try again.');
      }
    } catch (err) {
      setPasswordError(err.response?.data?.message || 'Password reset failed. Please try again.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleResendPasswordCode = async () => {
    if (passwordCooldown > 0) return;

    setPasswordError('');
    setPasswordLoading(true);

    try {
      await authAPI.forgotPassword(profile.email);
      setPasswordCooldown(60);
      setPasswordCode(['', '', '', '', '', '']);
      passwordInputRefs.current[0]?.focus();
    } catch (err) {
      if (err.response?.status === 429) {
        setPasswordError(err.response?.data?.message || 'Please wait before requesting another code.');
      } else {
        setPasswordCooldown(60);
      }
    } finally {
      setPasswordLoading(false);
    }
  };

  const isPasswordCodeComplete = passwordCode.every(digit => digit !== '');
  const isPasswordFormValid = isPasswordCodeComplete && newPassword && confirmPassword &&
                              !passwordFieldErrors.password && !passwordFieldErrors.confirmPassword;

  if (loading) {
    return (
      <>
        <Navigation />
        <div className="profile-page-container">
          <Container className="py-4">
            <div className="text-center">
              <Spinner animation="border" role="status" style={{ color: '#ffffff' }}>
                <span className="visually-hidden">Loading...</span>
              </Spinner>
              <p className="mt-2" style={{ color: '#ffffff' }}>Loading profile...</p>
            </div>
          </Container>
        </div>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <div className="profile-page-container">
        <Container className="py-4">
          <h2 className="mb-4">
            <i className="bi bi-person-circle me-2"></i>
            My Profile
          </h2>

        {error && (
          <Alert variant="danger" dismissible onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert variant="success" dismissible onClose={() => setSuccess(null)}>
            {success}
          </Alert>
        )}

        {profile && (
          <Row>
            <Col md={8}>
              <Card className="mb-4">
                <Card.Header className="d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">Profile Information</h5>
                  {!isEditing && (
                    <Button
                      variant="outline-primary"
                      size="sm"
                      onClick={() => setIsEditing(true)}
                    >
                      <i className="bi bi-pencil me-1"></i>
                      Edit Profile
                    </Button>
                  )}
                </Card.Header>
                <Card.Body>
                  <Form>
                    <Row>
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label>Username</Form.Label>
                          <Form.Control
                            type="text"
                            value={profile.username}
                            disabled
                            readOnly
                          />
                          <Form.Text className="text-muted">
                            Username cannot be changed
                          </Form.Text>
                        </Form.Group>
                      </Col>
                      {!isInfluencer && (
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label>User ID</Form.Label>
                            <Form.Control
                              type="text"
                              value={profile.user_id}
                              disabled
                              readOnly
                            />
                          </Form.Group>
                        </Col>
                      )}
                    </Row>

                    <Row>
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label>Full Name</Form.Label>
                          <Form.Control
                            type="text"
                            name="full_name"
                            value={formData.full_name}
                            onChange={handleInputChange}
                            disabled={!isEditing}
                            isInvalid={!!formErrors.full_name}
                            placeholder="Enter your full name"
                          />
                          <Form.Control.Feedback type="invalid">
                            {formErrors.full_name}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group className="mb-3">
                          <Form.Label>
                            Email Address
                            {profile.email_verified && (
                              <i
                                className="bi bi-patch-check-fill text-success ms-2"
                                title="Email verified"
                              ></i>
                            )}
                          </Form.Label>
                          <Form.Control
                            type="email"
                            name="email"
                            value={formData.email}
                            onChange={handleInputChange}
                            disabled={!isEditing}
                            isInvalid={!!formErrors.email}
                            placeholder="Enter your email"
                          />
                          <Form.Control.Feedback type="invalid">
                            {formErrors.email}
                          </Form.Control.Feedback>
                        </Form.Group>
                      </Col>
                    </Row>

                    {isEditing && (
                      <div className="d-flex justify-content-end gap-2">
                        <Button
                          variant="secondary"
                          onClick={handleCancelEdit}
                          disabled={isSaving}
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="primary"
                          onClick={handleSaveProfile}
                          disabled={isSaving}
                        >
                          {isSaving ? (
                            <>
                              <Spinner animation="border" size="sm" className="me-1" />
                              Saving...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-check-circle me-1"></i>
                              Save Changes
                            </>
                          )}
                        </Button>
                      </div>
                    )}
                  </Form>
                </Card.Body>
              </Card>

              {/* Instagram Connection Card */}
              <Card className="mb-4">
                  <Card.Header>
                    <h5 className="mb-0">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="#E1306C" className="me-2">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073z"/>
                        <path d="M12 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4z"/>
                        <circle cx="18.406" cy="5.594" r="1.44"/>
                      </svg>
                      Instagram Business
                    </h5>
                  </Card.Header>
                  <Card.Body>
                    {isLoadingConnection ? (
                      <div className="text-center">
                        <Spinner animation="border" size="sm" className="me-2" />
                        <span>Loading connection status...</span>
                      </div>
                    ) : instagramConnection ? (
                      <>
                        <div className="mb-3">
                          <small className="text-muted">Connection Status</small>
                          <div>
                            <Badge bg={instagramConnection.is_expired ? 'warning' : 'success'}>
                              <i className={`bi ${instagramConnection.is_expired ? 'bi-exclamation-circle' : 'bi-check-circle'} me-1`}></i>
                              {instagramConnection.is_expired ? 'Token Expired' : 'Connected'}
                            </Badge>
                          </div>
                        </div>

                        {instagramUsername && (
                          <div className="mb-3">
                            <small className="text-muted">Instagram Account</small>
                            <div className="fw-bold">@{instagramUsername}</div>
                          </div>
                        )}

                        <div className="mb-3">
                          <small className="text-muted">Token Expires</small>
                          <div className="small">
                            {instagramConnection.token_expiry ?
                              new Date(instagramConnection.token_expiry).toLocaleDateString() :
                              'No expiry date'
                            }
                          </div>
                        </div>

                        {instagramConnection.scope && (
                          <div className="mb-3">
                            <small className="text-muted">Permissions</small>
                            <div className="small">
                              {instagramConnection.scope.split(',').map((scope, idx) => (
                                <Badge key={idx} bg="secondary" className="me-1 mb-1" style={{ fontSize: '0.7rem' }}>
                                  {scope.trim()}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="d-grid gap-2">
                          {!isInfluencer && (
                            <>
                              <Button
                                variant="success"
                                onClick={handleStartAnalysis}
                                disabled={isSubmittingAnalysis || isLoadingConnection || instagramConnection?.is_expired}
                                className="w-100"
                              >
                                {isSubmittingAnalysis ? (
                                  <>
                                    <Spinner animation="border" size="sm" className="me-2" />
                                    Starting Analysis...
                                  </>
                                ) : (
                                  <>
                                    <i className="bi bi-graph-up-arrow me-1"></i>
                                    Start Analysis
                                  </>
                                )}
                              </Button>
                              {instagramConnection?.is_expired && (
                                <small className="text-warning text-center">
                                  <i className="bi bi-exclamation-triangle me-1"></i>
                                  Token expired. Please reconnect your account to start analysis.
                                </small>
                              )}
                              {!instagramConnection?.is_expired && (
                                <small className="text-muted text-center" style={{ fontSize: '0.75rem' }}>
                                  Analyze your Instagram profile's engagement, reach, and performance metrics
                                </small>
                              )}
                            </>
                          )}
                          <Button
                            variant="outline-danger"
                            size="sm"
                            onClick={handleInstagramDisconnect}
                            disabled={isLoadingConnection}
                            className="w-100"
                          >
                            <i className="bi bi-x-circle me-1"></i>
                            Disconnect Instagram
                          </Button>
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="text-muted small mb-3">
                          Connect your Instagram Business account to access analytics and insights.
                        </p>
                        <Button
                          variant="primary"
                          onClick={handleInstagramConnect}
                          disabled={isLoadingConnection}
                          className="w-100"
                          style={{
                            background: 'linear-gradient(45deg, #E1306C, #5B51D8)',
                            border: 'none'
                          }}
                        >
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="me-2">
                            <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073z"/>
                            <path d="M12 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4z"/>
                            <circle cx="18.406" cy="5.594" r="1.44"/>
                          </svg>
                          Connect Instagram Business
                        </Button>
                        <div className="mt-2">
                          <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                            You'll be redirected to Instagram to authorize the connection
                          </small>
                        </div>
                      </>
                    )}
                  </Card.Body>
              </Card>

              {/* TikTok Connection Card */}
              <Card className="mb-4">
                <Card.Header>
                  <h5 className="mb-0">
                    <i className="bi bi-tiktok me-2"></i>
                    TikTok Business
                  </h5>
                </Card.Header>
                <Card.Body>
                  {isLoadingTiktokConnection ? (
                    <div className="text-center">
                      <Spinner animation="border" size="sm" className="me-2" />
                      <span>Loading connection status...</span>
                    </div>
                  ) : tiktokConnection ? (
                    <>
                      <div className="mb-3">
                        <small className="text-muted">Connection Status</small>
                        <div>
                          <Badge bg={tiktokConnection.is_expired ? 'warning' : 'success'}>
                            <i className={`bi ${tiktokConnection.is_expired ? 'bi-exclamation-circle' : 'bi-check-circle'} me-1`}></i>
                            {tiktokConnection.is_expired ? 'Token Expired' : 'Connected'}
                          </Badge>
                        </div>
                      </div>

                      {(tiktokUsername || tiktokDisplayName) && (
                        <div className="mb-3">
                          <small className="text-muted">TikTok Account</small>
                          <div className="fw-bold">
                            {tiktokDisplayName && <span>{tiktokDisplayName}</span>}
                            {tiktokUsername && <span className="text-muted"> @{tiktokUsername}</span>}
                          </div>
                        </div>
                      )}

                      <div className="mb-3">
                        <small className="text-muted">Token Expires</small>
                        <div className="small">
                          {tiktokConnection.token_expiry ?
                            new Date(tiktokConnection.token_expiry).toLocaleDateString() :
                            'No expiry date'
                          }
                        </div>
                      </div>

                      {tiktokConnection.scope && (
                        <div className="mb-3">
                          <small className="text-muted">Permissions</small>
                          <div className="small">
                            {tiktokConnection.scope.split(',').slice(0, 4).map((scope, idx) => (
                              <Badge key={idx} bg="secondary" className="me-1 mb-1" style={{ fontSize: '0.7rem' }}>
                                {scope.trim()}
                              </Badge>
                            ))}
                            {tiktokConnection.scope.split(',').length > 4 && (
                              <Badge bg="secondary" className="me-1 mb-1" style={{ fontSize: '0.7rem' }}>
                                +{tiktokConnection.scope.split(',').length - 4} more
                              </Badge>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="d-grid gap-2">
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={handleTikTokDisconnect}
                          disabled={isLoadingTiktokConnection}
                          className="w-100"
                        >
                          <i className="bi bi-x-circle me-1"></i>
                          Disconnect TikTok
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-muted small mb-3">
                        Connect your TikTok Business account to access analytics and insights.
                      </p>
                      <Button
                        variant="dark"
                        onClick={handleTikTokConnect}
                        disabled={isLoadingTiktokConnection}
                        className="w-100"
                        style={{
                          background: '#000000',
                          border: 'none'
                        }}
                      >
                        <i className="bi bi-tiktok me-2"></i>
                        Connect TikTok Business
                      </Button>
                      <div className="mt-2">
                        <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                          You'll be redirected to TikTok to authorize the connection
                        </small>
                      </div>
                    </>
                  )}
                </Card.Body>
              </Card>

              {/* YouTube Channel Card */}
              <Card className="mb-4">
                <Card.Header>
                  <h5 className="mb-0">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#FF0000" className="me-2">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                    YouTube Channel
                  </h5>
                </Card.Header>
                <Card.Body>
                  <p className="text-muted small mb-3">
                    Connect your YouTube channel to get your access token for analytics integration.
                  </p>
                  <Button
                    variant="danger"
                    onClick={handleYouTubeConnect}
                    className="w-100"
                    style={{
                      background: '#FF0000',
                      border: 'none'
                    }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="me-2">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                    </svg>
                    Connect YouTube Channel
                  </Button>
                  <div className="mt-2">
                    <small className="text-muted" style={{ fontSize: '0.75rem' }}>
                      You'll be redirected to Google to authorize. After authorization, you'll see a page with your access token.
                    </small>
                  </div>
                </Card.Body>
              </Card>

              {/* Instagram Analysis Status Card */}
              {console.log('Analysis Status:', analysisStatus, 'Analysis Data:', analysisData)}
              {instagramConnection && (
                  <>
                    {(analysisStatus || analysisData) ? (
                      <Card className="mt-3" style={{ border: '2px solid red' }}>
                        <Card.Header>
                          <div className="d-flex justify-content-between align-items-center">
                            <h5 className="mb-0">
                              <i className="bi bi-graph-up-arrow me-2 text-primary"></i>
                              Instagram Analysis Status
                            </h5>
                            {analysisStatus && (
                              <Badge bg={getAnalysisStatusBadge(analysisStatus).variant}>
                                <i className={`bi ${getAnalysisStatusBadge(analysisStatus).icon} me-1`}></i>
                                {getAnalysisStatusBadge(analysisStatus).text}
                              </Badge>
                            )}
                          </div>
                        </Card.Header>
                        <Card.Body>
                      {isLoadingAnalysisStatus && !analysisStatus ? (
                        <div className="text-center py-3">
                          <Spinner animation="border" size="sm" className="me-2" />
                          <span>Loading analysis status...</span>
                        </div>
                      ) : (
                        <>
                          {/* Show progress bar for queued or in-progress status */}
                          {(analysisStatus === 'on_queue' || analysisStatus === 'in_progress') && (
                            <div className="mb-3">
                              <ProgressBar
                                animated
                                striped
                                now={analysisStatus === 'on_queue' ? 25 : 60}
                                variant={analysisStatus === 'on_queue' ? 'warning' : 'info'}
                                label={analysisStatus === 'on_queue' ? 'Queued' : 'Processing...'}
                              />
                              <p className="text-muted small mt-2 mb-0">
                                <i className="bi bi-info-circle me-1"></i>
                                {analysisStatus === 'on_queue'
                                  ? 'Your analysis is in the queue and will start processing soon.'
                                  : 'Your Instagram profile is being analyzed. This may take a few minutes.'}
                              </p>
                            </div>
                          )}

                          {/* Show error message */}
                          {analysisStatus === 'error' && (
                            <Alert variant="danger">
                              <i className="bi bi-exclamation-triangle me-2"></i>
                              <strong>Analysis Failed</strong>
                              <p className="mb-2 mt-2">
                                The analysis could not be completed. This might be due to Instagram API limitations or connectivity issues.
                              </p>
                              <Button
                                variant="outline-danger"
                                size="sm"
                                onClick={handleStartAnalysis}
                                disabled={isSubmittingAnalysis}
                              >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Retry Analysis
                              </Button>
                            </Alert>
                          )}

                          {/* Show completed analysis summary */}
                          {console.log('Checking completed status:', analysisStatus === 'completed', 'Has data:', !!analysisData)}
                          {analysisStatus === 'completed' && analysisData && (
                            <div>
                              <Alert variant="success" className="mb-3">
                                <i className="bi bi-check-circle-fill me-2"></i>
                                Analysis completed successfully!
                              </Alert>

                              {/* Key Metrics Summary */}
                              {console.log('Profile Summary:', analysisData.profile_summary)}
                              <Row className="mb-3">
                                <Col md={3} sm={6} className="mb-3">
                                  <div className="text-center p-3 border rounded">
                                    <h4 className="text-primary mb-1">
                                      {analysisData.profile_summary?.followers_count?.toLocaleString() || 0}
                                    </h4>
                                    <small className="text-muted">Followers</small>
                                  </div>
                                </Col>
                                <Col md={3} sm={6} className="mb-3">
                                  <div className="text-center p-3 border rounded">
                                    <h4 className="text-success mb-1">
                                      {analysisData.profile_summary?.engagement_rate?.toFixed(2) || 0}%
                                    </h4>
                                    <small className="text-muted">Engagement Rate</small>
                                  </div>
                                </Col>
                                <Col md={3} sm={6} className="mb-3">
                                  <div className="text-center p-3 border rounded">
                                    <h4 className="text-info mb-1">
                                      {analysisData.profile_summary?.media_count?.toLocaleString() || 0}
                                    </h4>
                                    <small className="text-muted">Media Count</small>
                                  </div>
                                </Col>
                                <Col md={3} sm={6} className="mb-3">
                                  <div className="text-center p-3 border rounded">
                                    <h4 className="text-warning mb-1">
                                      {analysisData.performance_insights?.reach_metrics?.total_reach?.toLocaleString() || 0}
                                    </h4>
                                    <small className="text-muted">Total Reach</small>
                                  </div>
                                </Col>
                              </Row>

                              {/* User Info */}
                              <div className="mb-3 p-3 bg-light rounded">
                                <Row>
                                  <Col md={6}>
                                    <p className="mb-2">
                                      <strong>Username:</strong> @{analysisData.profile_summary?.username}
                                    </p>
                                    <p className="mb-2">
                                      <strong>Full Name:</strong> {analysisData.profile_summary?.name || 'N/A'}
                                    </p>
                                    {analysisData.profile_summary?.account_type === 'BUSINESS' && (
                                      <Badge bg="info">
                                        <i className="bi bi-briefcase-fill me-1"></i>
                                        Business Account
                                      </Badge>
                                    )}
                                  </Col>
                                  <Col md={6}>
                                    <p className="mb-2">
                                      <strong>Category:</strong> {analysisData.predicted_categories_result?.data?.result?.final_label || 'N/A'}
                                    </p>
                                    <p className="mb-2">
                                      <strong>Bio:</strong> {analysisData.profile_summary?.biography?.substring(0, 100) || 'No bio available'}
                                      {analysisData.profile_summary?.biography?.length > 100 && '...'}
                                    </p>
                                  </Col>
                                </Row>
                              </div>

                              {/* View Full Analysis Button */}
                              {analysisData.predicted_categories_result?.data?.result && analysisData.ig_user_id && (
                                <div className="d-grid">
                                  <Button
                                    variant="primary"
                                    onClick={() => {
                                      console.log('Navigation debug:', {
                                        isInfluencer,
                                        ig_user_id: analysisData.ig_user_id,
                                        result_id: analysisData.predicted_categories_result.data.result.result_id,
                                        analysisData: analysisData
                                      });

                                      // Always use the user endpoint for consistency
                                      console.log('Navigating to user endpoint:', `/instagram-result/user/${analysisData.ig_user_id}`);
                                      navigate(`/instagram-result/user/${analysisData.ig_user_id}`);
                                    }}
                                    className="mt-3"
                                  >
                                    <i className="bi bi-bar-chart-line me-2"></i>
                                    View Full Analysis Report
                                  </Button>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Refresh button for any status */}
                          <div className="mt-3 text-center">
                            <Button
                              variant="outline-secondary"
                              size="sm"
                              onClick={fetchAnalysisStatus}
                              disabled={isLoadingAnalysisStatus}
                            >
                              {isLoadingAnalysisStatus ? (
                                <>
                                  <Spinner animation="border" size="sm" className="me-2" />
                                  Refreshing...
                                </>
                              ) : (
                                <>
                                  <i className="bi bi-arrow-clockwise me-1"></i>
                                  Refresh Status
                                </>
                              )}
                            </Button>
                          </div>
                        </>
                      )}
                    </Card.Body>
                  </Card>
                ) : (
                  <div className="mt-3 p-3 border border-warning bg-light">
                    <p className="text-muted mb-0">
                      <i className="bi bi-info-circle me-2"></i>
                      No analysis running. Click "Start Analysis" above to analyze your Instagram profile.
                    </p>
                  </div>
                )}
              </>
              )}
              {!isInfluencer && (
                <Card>
                  <Card.Header>
                    <h5 className="mb-0">Account Details</h5>
                  </Card.Header>
                  <Card.Body>
                    <Table responsive>
                      <tbody>
                        <tr>
                          <td className="fw-bold">Role</td>
                          <td>
                            <Badge bg={getRoleBadgeVariant(profile.role)}>
                              {profile.role?.replace('_', ' ').toUpperCase()}
                            </Badge>
                          </td>
                        </tr>

                        {profile.profile_type && (
                          <tr>
                            <td className="fw-bold">Profile Type</td>
                            <td>{profile.profile_type}</td>
                          </tr>
                        )}

                        {profile.tier && profile.role === 'influencer_creator' && (
                          <tr>
                            <td className="fw-bold">Subscription Tier</td>
                            <td>
                              <Badge bg={getTierBadgeVariant(profile.tier)}>
                                {profile.tier?.toUpperCase()}
                              </Badge>
                            </td>
                          </tr>
                        )}

                        {profile.tier_expires_at && profile.tier !== 'free' && (
                          <tr>
                            <td className="fw-bold">Tier Expires</td>
                            <td>{formatDate(profile.tier_expires_at)}</td>
                          </tr>
                        )}

                        <tr>
                          <td className="fw-bold">Account Status</td>
                          <td>
                            {profile.active_status ? (
                              <Badge bg="success">Active</Badge>
                            ) : (
                              <Badge bg="danger">Inactive</Badge>
                            )}
                          </td>
                        </tr>

                        <tr>
                          <td className="fw-bold">Email Verified</td>
                          <td>
                            {profile.email_verified ? (
                              <Badge bg="success">Verified</Badge>
                            ) : (
                              <Badge bg="warning">Not Verified</Badge>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </Table>
                  </Card.Body>
                </Card>
              )}
            </Col>

            <Col md={4}>
              <Card className="mb-4">
                <Card.Header>
                  <h5 className="mb-0">Activity Information</h5>
                </Card.Header>
                <Card.Body>
                  <div className="mb-3">
                    <small className="text-muted">Account Created</small>
                    <div className="fw-bold">{formatDate(profile.created_at)}</div>
                  </div>

                  <div className="mb-3">
                    <small className="text-muted">Last Updated</small>
                    <div className="fw-bold">{formatDate(profile.updated_at)}</div>
                  </div>

                  {profile.last_login && (
                    <div className="mb-3">
                      <small className="text-muted">Last Login</small>
                      <div className="fw-bold">{formatDate(profile.last_login)}</div>
                    </div>
                  )}

                  {profile.created_by && (
                    <div className="mb-3">
                      <small className="text-muted">Created By</small>
                      <div className="fw-bold">{profile.created_by}</div>
                    </div>
                  )}
                </Card.Body>
              </Card>

              {profile.tier_info && profile.role === 'influencer_creator' && (
                <Card className="mb-4">
                  <Card.Header>
                    <h5 className="mb-0">Tier Information</h5>
                  </Card.Header>
                  <Card.Body>
                    <div className="mb-3">
                      <small className="text-muted">Current Tier</small>
                      <div>
                        <Badge bg={getTierBadgeVariant(profile.tier_info.current_tier)} className="fs-6">
                          {profile.tier_info.current_tier?.toUpperCase()}
                        </Badge>
                      </div>
                    </div>

                    {profile.tier_info.expires_at && (
                      <div>
                        <small className="text-muted">Expires At</small>
                        <div className="fw-bold">{formatDate(profile.tier_info.expires_at)}</div>
                      </div>
                    )}
                  </Card.Body>
                </Card>
              )}

              {/* Security Card */}
              <Card className="mb-4">
                <Card.Header>
                  <h5 className="mb-0">
                    <i className="bi bi-shield-lock me-2"></i>
                    Security
                  </h5>
                </Card.Header>
                <Card.Body>
                  <p className="text-muted small mb-3">
                    Manage your account security settings
                  </p>
                  <Button
                    variant="outline-primary"
                    className="w-100"
                    onClick={handleOpenPasswordModal}
                  >
                    <i className="bi bi-key me-2"></i>
                    Change Password
                  </Button>
                </Card.Body>
              </Card>

            </Col>
          </Row>
        )}

        {/* Change Password Modal */}
        <Modal show={showPasswordModal} onHide={handleClosePasswordModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>
              <i className="bi bi-key me-2"></i>
              Change Password
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {passwordError && (
              <Alert variant="danger" dismissible onClose={() => setPasswordError('')}>
                {passwordError}
              </Alert>
            )}

            {passwordStep === 'request' && (
              <div className="text-center">
                <div className="mb-3">
                  <i className="bi bi-envelope" style={{ fontSize: '3rem', color: '#3D2589' }}></i>
                </div>
                <p className="text-muted">
                  We'll send a verification code to your email address:
                </p>
                <p className="fw-bold">{profile?.email}</p>
                <Button
                  variant="primary"
                  className="w-100"
                  onClick={handleRequestPasswordCode}
                  disabled={passwordLoading}
                >
                  {passwordLoading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Sending Code...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-send me-2"></i>
                      Send Verification Code
                    </>
                  )}
                </Button>
              </div>
            )}

            {passwordStep === 'verify' && (
              <>
                <div className="text-center mb-4">
                  <p className="text-muted">
                    Enter the 6-digit code sent to <strong>{profile?.email}</strong>
                  </p>
                </div>

                <Form.Group className="mb-4">
                  <Form.Label className="text-center w-100">Verification Code</Form.Label>
                  <div className="d-flex justify-content-center gap-2" onPaste={handlePasswordCodePaste}>
                    {passwordCode.map((digit, index) => (
                      <Form.Control
                        key={index}
                        ref={el => passwordInputRefs.current[index] = el}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handlePasswordCodeChange(index, e.target.value)}
                        onKeyDown={(e) => handlePasswordCodeKeyDown(index, e)}
                        disabled={passwordLoading}
                        className="text-center"
                        style={{
                          width: '45px',
                          height: '50px',
                          fontSize: '1.25rem',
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
                    onChange={handleNewPasswordChange}
                    disabled={passwordLoading}
                    isInvalid={!!passwordFieldErrors.password}
                  />
                  <Form.Control.Feedback type="invalid">
                    {passwordFieldErrors.password}
                  </Form.Control.Feedback>
                  <Form.Text className="text-muted">
                    Min 8 characters, uppercase, lowercase, and number
                  </Form.Text>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label>Confirm Password</Form.Label>
                  <Form.Control
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={handleConfirmPasswordChange}
                    disabled={passwordLoading}
                    isInvalid={!!passwordFieldErrors.confirmPassword}
                  />
                  <Form.Control.Feedback type="invalid">
                    {passwordFieldErrors.confirmPassword}
                  </Form.Control.Feedback>
                </Form.Group>

                <Button
                  variant="primary"
                  className="w-100 mb-3"
                  onClick={handleResetPassword}
                  disabled={passwordLoading || !isPasswordFormValid}
                >
                  {passwordLoading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Resetting...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-circle me-2"></i>
                      Reset Password
                    </>
                  )}
                </Button>

                <div className="text-center">
                  <Button
                    variant="link"
                    size="sm"
                    onClick={handleResendPasswordCode}
                    disabled={passwordLoading || passwordCooldown > 0}
                    style={{ color: '#3D2589' }}
                  >
                    {passwordCooldown > 0 ? `Resend code in ${passwordCooldown}s` : 'Resend code'}
                  </Button>
                </div>
              </>
            )}

            {passwordStep === 'success' && (
              <div className="text-center">
                <div className="mb-3">
                  <i className="bi bi-check-circle-fill text-success" style={{ fontSize: '4rem' }}></i>
                </div>
                <h5 className="text-success mb-3">Password Changed Successfully!</h5>
                <p className="text-muted">
                  Your password has been updated. You will be logged out from all devices for security.
                </p>
                <Button
                  variant="primary"
                  className="w-100"
                  onClick={() => {
                    handleClosePasswordModal();
                    // Optionally redirect to login
                    navigate('/login', {
                      state: { message: 'Password changed successfully. Please sign in with your new password.' }
                    });
                  }}
                >
                  <i className="bi bi-box-arrow-in-right me-2"></i>
                  Go to Login
                </Button>
              </div>
            )}
          </Modal.Body>
        </Modal>
        </Container>
      </div>
    </>
  );
};

export default UserProfile;