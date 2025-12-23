import React, { useState, useEffect } from 'react';
import { Container, Row, Col, Card, Alert, Spinner, Button, Badge } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import Navigation from '../components/Navigation';
import { useAuth } from '../contexts/AuthContext';
import { datasetAPI, temporaryUrlsAPI } from '../services/api';

const Dashboard = () => {
  const { user, isAdmin, isLabeler, isInfluencer } = useAuth();
  const navigate = useNavigate();
  const [metadata, setMetadata] = useState(null);
  const [tempUrlStats, setTempUrlStats] = useState(null);
  const [myTempUrlStats, setMyTempUrlStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Redirect influencers to profile page
  useEffect(() => {
    if (isInfluencer) {
      navigate('/profile');
    }
  }, [isInfluencer, navigate]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch data based on role
      if (isAdmin) {
        // Fetch dataset metadata details (without users list)
        const metadataResponse = await datasetAPI.getMetadataDetails();
        setMetadata(metadataResponse);
        
        // Fetch temporary URLs statistics
        try {
          const tempStatsResponse = await temporaryUrlsAPI.getStatistics();
          if (tempStatsResponse.status === 'success') {
            setTempUrlStats(tempStatsResponse.data.statistics);
          }
        } catch (err) {
          console.error('Error fetching temp URL stats:', err);
        }
      } else if (isLabeler) {
        // Fetch labeler's own statistics
        try {
          const myStatsResponse = await temporaryUrlsAPI.getMyStats();
          if (myStatsResponse.status === 'success') {
            setMyTempUrlStats(myStatsResponse.data.statistics);
          }
        } catch (err) {
          console.error('Error fetching my stats:', err);
        }
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const renderLabelerDashboard = () => (
    <>
      {/* Welcome card with stats */}
      <Row className="mb-4">
        <Col md={8}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Welcome, {user?.full_name || user?.username}!</h5>
            </Card.Header>
            <Card.Body>
              <p className="mb-4">
                Thank you for contributing to the Involo Dataset. Your role is crucial in building our comprehensive database.
              </p>
              <Alert variant="info">
                <i className="bi bi-info-circle me-2"></i>
                <strong>Quick Start:</strong> Click "Submit New URL" below to add Instagram profiles to our dataset for review.
              </Alert>
            </Card.Body>
          </Card>
        </Col>
        <Col md={4}>
          <Card className="performance-card text-white">
            <Card.Body className="text-center">
              <i className="bi bi-graph-up" style={{ fontSize: '3rem' }}></i>
              <h5 className="mt-3">Your Performance</h5>
              {myTempUrlStats?.user ? (
                <>
                  <div className="display-4">
                    {myTempUrlStats.user.approval_rate?.toFixed(1) || 0}%
                  </div>
                  <p className="mb-0">Approval Rate</p>
                  <small>
                    {myTempUrlStats.user.total_submissions || 0} total submissions
                  </small>
                </>
              ) : (
                <p className="mb-0">No submissions yet</p>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Stats Cards */}
      {myTempUrlStats?.user && (
        <Row className="mb-4">
          <Col md={3}>
            <Card className="stat-card">
              <Card.Body className="text-center">
                <h5 className="text-muted">Total Submissions</h5>
                <h2 className="mb-0">{myTempUrlStats.user.total_submissions || 0}</h2>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="stat-card">
              <Card.Body className="text-center">
                <h5 className="text-muted">Approved</h5>
                <h2 className="mb-0 text-success">
                  {myTempUrlStats.user.by_status?.approved || 0}
                </h2>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="stat-card">
              <Card.Body className="text-center">
                <h5 className="text-muted">Pending</h5>
                <h2 className="mb-0 text-warning">
                  {myTempUrlStats.user.by_status?.pending || 0}
                </h2>
              </Card.Body>
            </Card>
          </Col>
          <Col md={3}>
            <Card className="stat-card">
              <Card.Body className="text-center">
                <h5 className="text-muted">Rejected</h5>
                <h2 className="mb-0 text-danger">
                  {myTempUrlStats.user.by_status?.rejected || 0}
                </h2>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      <Row>
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Quick Actions</h5>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Link to="/submit-url" className="btn btn-primary">
                  <i className="bi bi-plus-circle me-2"></i>
                  Submit New URL
                </Link>
                <Link to="/leaderboard" className="btn btn-outline-primary">
                  <i className="bi bi-trophy me-2"></i>
                  View Leaderboard
                </Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Resources</h5>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Button variant="outline-secondary" disabled>
                  <i className="bi bi-file-text me-2"></i>
                  Finding New Accounts (Türkçe)
                </Button>
                <Button variant="outline-secondary" disabled>
                  <i className="bi bi-file-text me-2"></i>
                  Finding New Accounts (English)
                </Button>
              </div>
              <small className="text-muted mt-2 d-block">Documentation coming soon</small>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );

  const renderAdminDashboard = () => (
    <>
      {/* Dataset Overview */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="stat-card">
            <Card.Body className="text-center">
              <h5 className="text-muted">Dataset Users</h5>
              <h2 className="mb-0">{metadata?.statistics?.total_users || metadata?.users_count || 0}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card">
            <Card.Body className="text-center">
              <h5 className="text-muted">Total Batches</h5>
              <h2 className="mb-0">{metadata?.batch_ids?.length || 0}</h2>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card">
            <Card.Body className="text-center">
              <h5 className="text-muted">Downloaded</h5>
              <h2 className="mb-0 text-info">
                {metadata?.statistics?.downloaded_users || 0}
              </h2>
              {metadata?.statistics?.download_percentage && (
                <small className="text-muted">
                  {metadata.statistics.download_percentage.toFixed(1)}%
                </small>
              )}
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="stat-card">
            <Card.Body className="text-center">
              <h5 className="text-muted">Pending Review</h5>
              <h2 className="mb-0 text-warning">
                {tempUrlStats?.overall?.by_status?.pending || 0}
              </h2>
              {(tempUrlStats?.overall?.by_status?.pending || 0) > 0 && (
                <Link to="/pending-approvals">
                  <small>Review now →</small>
                </Link>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Temporary URLs Statistics */}
      {tempUrlStats && (
        <Row className="mb-4">
          <Col md={12}>
            <Card>
              <Card.Header>
                <h5 className="mb-0">Submission Queue Overview</h5>
              </Card.Header>
              <Card.Body>
                <Row>
                  <Col md={3} className="text-center">
                    <h4>{tempUrlStats.overall?.total || 0}</h4>
                    <p className="text-muted mb-0">Total Submissions</p>
                  </Col>
                  <Col md={3} className="text-center">
                    <h4 className="text-success">{tempUrlStats.overall?.by_status?.approved || 0}</h4>
                    <p className="text-muted mb-0">Approved</p>
                  </Col>
                  <Col md={3} className="text-center">
                    <h4 className="text-danger">{tempUrlStats.overall?.by_status?.rejected || 0}</h4>
                    <p className="text-muted mb-0">Rejected</p>
                  </Col>
                  <Col md={3} className="text-center">
                    <h4 className="text-info">{tempUrlStats.overall?.needs_admin_categorization || 0}</h4>
                    <p className="text-muted mb-0">Need Categorization</p>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      <Row>
        <Col md={6}>
          <Card>
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Quick Actions</h5>
                {(tempUrlStats?.overall?.by_status?.pending || 0) > 0 && (
                  <Badge bg="warning" text="dark">
                    {tempUrlStats.overall.by_status.pending} pending
                  </Badge>
                )}
              </div>
            </Card.Header>
            <Card.Body>
              <div className="d-grid gap-2">
                <Link 
                  to="/pending-approvals" 
                  className={`btn ${(tempUrlStats?.overall?.by_status?.pending || 0) > 0 ? 'btn-warning' : 'btn-primary'}`}
                >
                  <i className="bi bi-clock-history me-2"></i>
                  Review Pending Approvals
                  {(tempUrlStats?.overall?.by_status?.pending || 0) > 0 && (
                    <Badge bg="light" text="dark" className="ms-2">
                      {tempUrlStats.overall.by_status.pending}
                    </Badge>
                  )}
                </Link>
                <Link to="/manage-dataset" className="btn btn-outline-primary">
                  <i className="bi bi-gear me-2"></i>
                  Manage Dataset
                </Link>
                <Link to="/labeler-stats" className="btn btn-outline-primary">
                  <i className="bi bi-people me-2"></i>
                  View Labeler Statistics
                </Link>
                <Link to="/users-management" className="btn btn-outline-primary">
                  <i className="bi bi-person-gear me-2"></i>
                  Manage Users
                </Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Dataset Info</h5>
            </Card.Header>
            <Card.Body>
              <p><strong>Name:</strong> {metadata?.name || 'N/A'}</p>
              <p><strong>Version:</strong> {metadata?.version || 'N/A'}</p>
              <p><strong>Created:</strong> {metadata?.created_at ? new Date(metadata.created_at).toLocaleDateString() : 'N/A'}</p>
              <p><strong>Last Edited:</strong> {metadata?.last_edited ? new Date(metadata.last_edited).toLocaleDateString() : 'N/A'}</p>
              <p className="mb-0 text-muted">{metadata?.description || ''}</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );

  const renderInfluencerDashboard = () => (
    <>
      <Row className="mb-4">
        <Col md={12}>
          <Card>
            <Card.Body className="text-center py-5">
              <i className="bi bi-person-circle" style={{ fontSize: '4rem', color: '#6c757d' }}></i>
              <h3 className="mt-3">Welcome, {user?.full_name || user?.username}!</h3>
              <p className="text-muted mb-0">
                You're logged in as an Influencer/Creator. Your access is currently limited.
              </p>
              <p className="text-muted">
                Please contact your administrator for more information about available features.
              </p>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );

  // Determine which dashboard to render based on role
  const renderDashboard = () => {
    if (loading) {
      return (
        <div className="loading-container">
          <Spinner animation="border" />
        </div>
      );
    }

    if (error && isAdmin) {
      return <Alert variant="danger">{error}</Alert>;
    }

    // Render based on user role
    if (isInfluencer) {
      return renderInfluencerDashboard();
    } else if (isLabeler) {
      return renderLabelerDashboard();
    } else if (isAdmin) {
      return renderAdminDashboard();
    }

    // Default fallback
    return (
      <Alert variant="info">
        <i className="bi bi-info-circle me-2"></i>
        Unable to determine your role. Please contact an administrator.
      </Alert>
    );
  };

  return (
    <>
      <Navigation />
      <Container>
        <h1 className="mb-4">
          Welcome back, {user?.full_name || user?.username}!
        </h1>

        {renderDashboard()}
      </Container>
    </>
  );
};

export default Dashboard;