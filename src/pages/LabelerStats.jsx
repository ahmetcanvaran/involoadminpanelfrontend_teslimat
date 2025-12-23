import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Card, 
  Table, 
  Badge, 
  Alert, 
  Spinner, 
  Row, 
  Col, 
  ProgressBar,
  Nav,
  Tab,
  ListGroup,
  ButtonGroup,
  Button
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { userAPI, temporaryUrlsAPI } from '../services/api';
import api from '../services/api';
import AdjustPerformanceModal from '../components/LabelerStats/AdjustPerformanceModal';

const LabelerStats = () => {
  const [statistics, setStatistics] = useState(null);
  const [tempUrlStatistics, setTempUrlStatistics] = useState(null);
  const [labelers, setLabelers] = useState([]);
  const [labelerSubmissions, setLabelerSubmissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('overview');

  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedLabeler, setSelectedLabeler] = useState(null);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch overall user statistics
      const statsResponse = await userAPI.getStatistics();
      setStatistics(statsResponse.statistics);
      
      // Fetch labelers list
      const labelersResponse = await userAPI.getLabelers();
      const labelersList = labelersResponse.labelers || [];
      setLabelers(labelersList);
      
      // Fetch temporary URL statistics
      const tempUrlStatsResponse = await temporaryUrlsAPI.getStatistics();
      if (tempUrlStatsResponse.status === 'success') {
        setTempUrlStatistics(tempUrlStatsResponse.data.statistics);
      }
      
      // Fetch individual labeler performance statistics from LabelerPerformanceDatabase
      const performanceStats = {};
      try {
        // First try to get all performance data in one call
        const performanceResponse = await api.get('/performance/stats');
        if (performanceResponse.data.data.individual_stats) {
          // Admin view - has all labeler stats
          performanceResponse.data.data.individual_stats.forEach(stat => {
            performanceStats[stat.user_id] = {
              total: stat.total_submissions,
              approved: stat.approved_submissions,
              rejected: stat.rejected_submissions,
              pending: stat.pending_submissions,
              total_submitted: stat.total_submitted,
              accuracy: stat.accuracy_rate / 100, // Convert back to decimal
              submission_rate: stat.submission_rate,
              recent_activity_score: stat.recent_activity_score,
              last_activity: stat.last_activity,
              last_submission: stat.last_submission
            };
          });
        }
      } catch (err) {
        console.error('Error fetching performance data:', err);
        
        // Fallback: fetch individual labeler submission statistics from temporary URLs
        for (const labeler of labelersList) {
          try {
            const userSubmissionsResponse = await temporaryUrlsAPI.getUserSubmissions(labeler.user_id);
            if (userSubmissionsResponse.status === 'success') {
              const submissions = userSubmissionsResponse.data.submissions || [];
              
              // Calculate statistics for this labeler
              performanceStats[labeler.user_id] = {
                total: submissions.length,
                approved: submissions.filter(s => s.status === 'approved').length,
                rejected: submissions.filter(s => s.status === 'rejected').length,
                pending: submissions.filter(s => s.status === 'pending').length,
                needs_review: submissions.filter(s => s.status === 'needs_review').length
              };
              
              // Calculate accuracy rate
              const reviewed = performanceStats[labeler.user_id].approved + performanceStats[labeler.user_id].rejected;
              if (reviewed > 0) {
                performanceStats[labeler.user_id].accuracy = performanceStats[labeler.user_id].approved / reviewed;
              } else {
                performanceStats[labeler.user_id].accuracy = null;
              }
            }
          } catch (err) {
            console.error(`Error fetching submissions for labeler ${labeler.user_id}:`, err);
          }
        }
      }
      
      setLabelerSubmissions(performanceStats);
      
    } catch (err) {
      console.error('Error fetching statistics:', err);
      setError('Failed to load labeler statistics');
    } finally {
      setLoading(false);
    }
  };

  const formatAccuracy = (accuracy) => {
    if (!accuracy && accuracy !== 0) return 'N/A';
    return `${(accuracy * 100).toFixed(1)}%`;
  };

  const getAccuracyVariant = (accuracy) => {
    if (!accuracy && accuracy !== 0) return 'secondary';
    if (accuracy >= 0.9) return 'success';
    if (accuracy >= 0.7) return 'warning';
    return 'danger';
  };

  const getStatusBadge = (active) => {
    return active ? (
      <Badge bg="success">Active</Badge>
    ) : (
      <Badge bg="secondary">Inactive</Badge>
    );
  };

  const handleAdjustPerformance = (labeler) => {
    setSelectedLabeler(labeler);
    setShowAdjustModal(true);
  };

  const handleAdjustmentSuccess = async (response) => {
    // Show success message
    setMessage({ 
      type: 'success', 
      text: `Performance adjusted successfully for ${selectedLabeler.username}` 
    });
    
    // Refresh statistics
    await fetchStatistics();
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="loading-container">
          <Spinner animation="border" />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <Container>
        <h1 className="mb-4">Labeler Statistics</h1>

        {error && <Alert variant="danger">{error}</Alert>}
        
        {message.text && (
          <Alert 
            variant={message.type} 
            dismissible 
            onClose={() => setMessage({ type: '', text: '' })}
          >
            {message.text}
          </Alert>
        )}

        <Tab.Container activeKey={activeTab} onSelect={setActiveTab}>
          <Nav variant="tabs" className="mb-4">
            <Nav.Item>
              <Nav.Link eventKey="overview">Overview</Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="submissions">Submission Analytics</Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="performance">Individual Performance</Nav.Link>
            </Nav.Item>
          </Nav>

          <Tab.Content>
            {/* Overview Tab */}
            <Tab.Pane eventKey="overview">
              {/* Overall Statistics */}
              <Row className="mb-4">
                <Col md={3}>
                  <Card className="stat-card">
                    <Card.Body className="text-center">
                      <h5 className="text-muted">Total Labelers</h5>
                      <h2 className="mb-0">{statistics?.total_labelers || 0}</h2>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="stat-card">
                    <Card.Body className="text-center">
                      <h5 className="text-muted">Active Labelers</h5>
                      <h2 className="mb-0 text-success">{statistics?.active_labelers || 0}</h2>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="stat-card">
                    <Card.Body className="text-center">
                      <h5 className="text-muted">Total Submissions</h5>
                      <h2 className="mb-0 text-primary">{tempUrlStatistics?.overall?.total || 0}</h2>
                    </Card.Body>
                  </Card>
                </Col>
                <Col md={3}>
                  <Card className="stat-card performance-card">
                    <Card.Body className="text-center">
                      <h5 className="card-title">Average Accuracy</h5>
                      <div className="display-4">
                        {(() => {
                          // Calculate overall accuracy from performance data
                          const performanceData = Object.values(labelerSubmissions);
                          if (performanceData.length === 0) return 'N/A';
                          
                          const validData = performanceData.filter(stats => 
                            stats.accuracy !== null && stats.accuracy !== undefined
                          );
                          
                          if (validData.length === 0) return 'N/A';
                          
                          const avgAccuracy = validData.reduce((sum, stats) => 
                            sum + stats.accuracy, 0
                          ) / validData.length;
                          
                          return formatAccuracy(avgAccuracy);
                        })()}
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              </Row>

              {/* Submission Status Distribution */}
              {tempUrlStatistics && (
                <Card className="mb-4">
                  <Card.Header>
                    <h5 className="mb-0">Overall Submission Status Distribution</h5>
                  </Card.Header>
                  <Card.Body>
                    <Row>
                      <Col md={3} className="text-center mb-3">
                        <h4 className="text-warning">{tempUrlStatistics.overall?.by_status?.pending || 0}</h4>
                        <p className="text-muted mb-0">Pending Review</p>
                        <small className="text-muted">
                          {tempUrlStatistics.overall?.total > 0 
                            ? `${((tempUrlStatistics.overall?.by_status?.pending || 0) / tempUrlStatistics.overall.total * 100).toFixed(1)}%`
                            : '0%'}
                        </small>
                      </Col>
                      <Col md={3} className="text-center mb-3">
                        <h4 className="text-success">{tempUrlStatistics.overall?.by_status?.approved || 0}</h4>
                        <p className="text-muted mb-0">Approved</p>
                        <small className="text-muted">
                          {tempUrlStatistics.overall?.total > 0 
                            ? `${((tempUrlStatistics.overall?.by_status?.approved || 0) / tempUrlStatistics.overall.total * 100).toFixed(1)}%`
                            : '0%'}
                        </small>
                      </Col>
                      <Col md={3} className="text-center mb-3">
                        <h4 className="text-danger">{tempUrlStatistics.overall?.by_status?.rejected || 0}</h4>
                        <p className="text-muted mb-0">Rejected</p>
                        <small className="text-muted">
                          {tempUrlStatistics.overall?.total > 0 
                            ? `${((tempUrlStatistics.overall?.by_status?.rejected || 0) / tempUrlStatistics.overall.total * 100).toFixed(1)}%`
                            : '0%'}
                        </small>
                      </Col>
                      <Col md={3} className="text-center mb-3">
                        <h4 className="text-info">{tempUrlStatistics.overall?.by_status?.needs_review || 0}</h4>
                        <p className="text-muted mb-0">Needs Review</p>
                        <small className="text-muted">
                          {tempUrlStatistics.overall?.total > 0 
                            ? `${((tempUrlStatistics.overall?.by_status?.needs_review || 0) / tempUrlStatistics.overall.total * 100).toFixed(1)}%`
                            : '0%'}
                        </small>
                      </Col>
                    </Row>

                    {/* Progress Bar Visualization */}
                    <div className="mt-4">
                      <h6>Status Distribution</h6>
                      <ProgressBar>
                        <ProgressBar 
                          variant="success" 
                          now={tempUrlStatistics.overall?.total > 0 ? (tempUrlStatistics.overall?.by_status?.approved || 0) / tempUrlStatistics.overall.total * 100 : 0} 
                          label={`${((tempUrlStatistics.overall?.by_status?.approved || 0) / (tempUrlStatistics.overall?.total || 1) * 100).toFixed(0)}%`}
                        />
                        <ProgressBar 
                          variant="warning" 
                          now={tempUrlStatistics.overall?.total > 0 ? (tempUrlStatistics.overall?.by_status?.pending || 0) / tempUrlStatistics.overall.total * 100 : 0} 
                        />
                        <ProgressBar 
                          variant="danger" 
                          now={tempUrlStatistics.overall?.total > 0 ? (tempUrlStatistics.overall?.by_status?.rejected || 0) / tempUrlStatistics.overall.total * 100 : 0} 
                        />
                        <ProgressBar 
                          variant="info" 
                          now={tempUrlStatistics.overall?.total > 0 ? (tempUrlStatistics.overall?.by_status?.needs_review || 0) / tempUrlStatistics.overall.total * 100 : 0} 
                        />
                      </ProgressBar>
                    </div>
                  </Card.Body>
                </Card>
              )}
            </Tab.Pane>

            {/* Submission Analytics Tab */}
            <Tab.Pane eventKey="submissions">
              {tempUrlStatistics && (
                <>
                  {/* Special Categories */}
                  <Row className="mb-4">
                    <Col md={6}>
                      <Card>
                        <Card.Body>
                          <h5 className="mb-3">Special Submission Categories</h5>
                          <ListGroup variant="flush">
                            <ListGroup.Item className="d-flex justify-content-between align-items-center">
                              <span>
                                <i className="bi bi-question-circle me-2 text-info"></i>
                                Need Admin Categorization
                              </span>
                              <Badge bg="info" pill>
                                {tempUrlStatistics.overall?.needs_admin_categorization || 0}
                              </Badge>
                            </ListGroup.Item>
                            <ListGroup.Item className="d-flex justify-content-between align-items-center">
                              <span>
                                <i className="bi bi-pencil-square me-2 text-primary"></i>
                                Category Modified by Admin
                              </span>
                              <Badge bg="primary" pill>
                                {tempUrlStatistics.overall?.category_modified || 0}
                              </Badge>
                            </ListGroup.Item>
                          </ListGroup>
                        </Card.Body>
                      </Card>
                    </Col>
                    <Col md={6}>
                      <Card>
                        <Card.Body>
                          <h5 className="mb-3">Approval Metrics</h5>
                          <div className="mb-3">
                            <div className="d-flex justify-content-between mb-1">
                              <span>Approval Rate</span>
                              <strong>
                                {tempUrlStatistics.overall?.by_status?.approved && tempUrlStatistics.overall?.by_status?.rejected
                                  ? `${((tempUrlStatistics.overall.by_status.approved / (tempUrlStatistics.overall.by_status.approved + tempUrlStatistics.overall.by_status.rejected)) * 100).toFixed(1)}%`
                                  : 'N/A'}
                              </strong>
                            </div>
                            <ProgressBar 
                              variant="success" 
                              now={
                                tempUrlStatistics.overall?.by_status?.approved && tempUrlStatistics.overall?.by_status?.rejected
                                  ? (tempUrlStatistics.overall.by_status.approved / (tempUrlStatistics.overall.by_status.approved + tempUrlStatistics.overall.by_status.rejected)) * 100
                                  : 0
                              }
                            />
                          </div>
                          <p className="text-muted mb-0">
                            <small>
                              Based on {(tempUrlStatistics.overall?.by_status?.approved || 0) + (tempUrlStatistics.overall?.by_status?.rejected || 0)} reviewed submissions
                            </small>
                          </p>
                        </Card.Body>
                      </Card>
                    </Col>
                  </Row>

                  {/* Submission Flow */}
                  <Card>
                    <Card.Header>
                      <h5 className="mb-0">Submission Processing Flow</h5>
                    </Card.Header>
                    <Card.Body>
                      <Row className="text-center">
                        <Col md={3}>
                          <div className="p-3 bg-light rounded">
                            <h6 className="text-primary">Total Submitted</h6>
                            <h3>{tempUrlStatistics.overall?.total || 0}</h3>
                          </div>
                        </Col>
                        <Col md={1} className="d-flex align-items-center justify-content-center">
                          <i className="bi bi-arrow-right text-muted"></i>
                        </Col>
                        <Col md={3}>
                          <div className="p-3 bg-warning bg-opacity-10 rounded">
                            <h6 className="text-warning">Awaiting Review</h6>
                            <h3>{(tempUrlStatistics.overall?.by_status?.pending || 0) + (tempUrlStatistics.overall?.by_status?.needs_review || 0)}</h3>
                          </div>
                        </Col>
                        <Col md={1} className="d-flex align-items-center justify-content-center">
                          <i className="bi bi-arrow-right text-muted"></i>
                        </Col>
                        <Col md={4}>
                          <Row>
                            <Col md={6}>
                              <div className="p-3 bg-success bg-opacity-10 rounded mb-2">
                                <h6 className="text-success">Approved</h6>
                                <h3>{tempUrlStatistics.overall?.by_status?.approved || 0}</h3>
                              </div>
                            </Col>
                            <Col md={6}>
                              <div className="p-3 bg-danger bg-opacity-10 rounded mb-2">
                                <h6 className="text-danger">Rejected</h6>
                                <h3>{tempUrlStatistics.overall?.by_status?.rejected || 0}</h3>
                              </div>
                            </Col>
                          </Row>
                        </Col>
                      </Row>
                    </Card.Body>
                  </Card>
                </>
              )}
            </Tab.Pane>

            {/* Individual Performance Tab */}
            <Tab.Pane eventKey="performance">
              {/* Check if performance data is available */}
              {Object.keys(labelerSubmissions).length === 0 && labelers.length > 0 && (
                <Alert variant="warning">
                  <i className="bi bi-exclamation-triangle me-2"></i>
                  <strong>Performance data unavailable.</strong> The performance tracking system may not be configured or accessible. 
                  Showing basic submission counts from temporary URL data instead.
                </Alert>
              )}
              
              {/* Individual Labeler Statistics */}
              <Card>
                <Card.Header>
                  <div className="d-flex justify-content-between align-items-center">
                    <h5 className="mb-0">Individual Labeler Performance</h5>
                    <small className="text-muted">Data from Performance Tracking System</small>
                  </div>
                </Card.Header>
                <Card.Body className="p-0">
                  <div className="table-responsive">
                    <Table responsive striped hover className="mb-0">
                      <thead>
                        <tr>
                          <th>Username</th>
                          <th>Email</th>
                          <th>Status</th>
                          <th>Total Submitted</th>
                          <th>Pending</th>
                          <th>Approved</th>
                          <th>Rejected</th>
                          <th>Accuracy</th>
                          <th>Submission Rate</th>
                          <th>Activity Score</th>
                          <th>Last Activity</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {labelers.map((labeler) => {
                          const stats = labelerSubmissions[labeler.user_id] || {
                            total: 0,
                            approved: 0,
                            rejected: 0,
                            pending: 0,
                            total_submitted: 0,
                            accuracy: null,
                            submission_rate: 0,
                            recent_activity_score: 0,
                            last_activity: null,
                            last_submission: null
                          };
                          
                          return (
                            <tr key={labeler.user_id}>
                              <td>{labeler.username}</td>
                              <td>{labeler.email}</td>
                              <td>{getStatusBadge(labeler.active_status)}</td>
                              <td>{stats.total_submitted || stats.total || 0}</td>
                              <td className="text-warning">{stats.pending + (stats.needs_review || 0)}</td>
                              <td className="text-success">{stats.approved}</td>
                              <td className="text-danger">{stats.rejected}</td>
                              <td>
                                <div style={{ minWidth: '120px' }}>
                                  <ProgressBar 
                                    now={stats.accuracy ? stats.accuracy * 100 : 0} 
                                    variant={getAccuracyVariant(stats.accuracy)}
                                    label={formatAccuracy(stats.accuracy)}
                                  />
                                </div>
                              </td>
                              <td>
                                {stats.submission_rate ? (
                                  <Badge bg="info">{stats.submission_rate}/day</Badge>
                                ) : (
                                  <span className="text-muted">-</span>
                                )}
                              </td>
                              <td>
                                {stats.recent_activity_score ? (
                                  <Badge bg={stats.recent_activity_score > 50 ? 'success' : 'warning'}>
                                    {stats.recent_activity_score}%
                                  </Badge>
                                ) : (
                                  <span className="text-muted">-</span>
                                )}
                              </td>
                              <td>
                                <small className="text-muted">
                                  {stats.last_activity ? 
                                    new Date(stats.last_activity).toLocaleDateString() : 
                                    'Never'}
                                </small>
                              </td>
                              <td>
                                <ButtonGroup size="sm">
                                  {/* View Details button (optional) */}
                                  <Button
                                    variant="outline-info"
                                    onClick={() => console.log('View details for', labeler.username)}
                                    title="View Details"
                                  >
                                    <i className="bi bi-eye"></i>
                                  </Button>
                                  
                                  {/* Adjust Performance button */}
                                  <Button
                                    variant="outline-warning"
                                    onClick={() => handleAdjustPerformance(labeler)}
                                    title="Adjust Performance"
                                  >
                                    <i className="bi bi-pencil-square"></i>
                                  </Button>
                                </ButtonGroup>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </Table>
                    
                    {labelers.length === 0 && (
                      <div className="text-center py-3">
                        <p className="text-muted mb-0">No labelers found</p>
                      </div>
                    )}
                  </div>
                </Card.Body>
              </Card>

              {/* Performance Distribution */}
              <Card className="mt-4">
                <Card.Header>
                  <h5 className="mb-0">Performance Distribution</h5>
                </Card.Header>
                <Card.Body>
                  <Row>
                    <Col md={4}>
                      <div className="text-center">
                        <h6>High Performers (90%+)</h6>
                        <h3 className="text-success">
                          {Object.values(labelerSubmissions).filter(stats => stats.accuracy >= 0.9).length}
                        </h3>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="text-center">
                        <h6>Good Performers (70-89%)</h6>
                        <h3 className="text-warning">
                          {Object.values(labelerSubmissions).filter(stats => 
                            stats.accuracy >= 0.7 && stats.accuracy < 0.9
                          ).length}
                        </h3>
                      </div>
                    </Col>
                    <Col md={4}>
                      <div className="text-center">
                        <h6>Need Improvement (&lt;70%)</h6>
                        <h3 className="text-danger">
                          {Object.values(labelerSubmissions).filter(stats => 
                            stats.accuracy < 0.7 && stats.accuracy !== null
                          ).length}
                        </h3>
                      </div>
                    </Col>
                  </Row>

                  {/* Additional Performance Metrics */}
                  <hr className="my-4" />
                  <Row>
                    <Col md={3} className="text-center">
                      <h6>Active Labelers</h6>
                      <h3 className="text-primary">
                        {Object.values(labelerSubmissions).filter(stats => 
                          stats.recent_activity_score > 0
                        ).length}
                      </h3>
                      <small className="text-muted">
                        Recent activity score &gt; 0
                      </small>
                    </Col>
                    <Col md={3} className="text-center">
                      <h6>High Activity</h6>
                      <h3 className="text-info">
                        {Object.values(labelerSubmissions).filter(stats => 
                          stats.submission_rate > 5
                        ).length}
                      </h3>
                      <small className="text-muted">
                        &gt;5 submissions/day
                      </small>
                    </Col>
                    <Col md={3} className="text-center">
                      <h6>Total Submitted</h6>
                      <h3 className="text-success">
                        {Object.values(labelerSubmissions).reduce((sum, stats) => 
                          sum + (stats.total_submitted || stats.total || 0), 0
                        )}
                      </h3>
                      <small className="text-muted">
                        All-time submissions
                      </small>
                    </Col>
                    <Col md={3} className="text-center">
                      <h6>Pending Review</h6>
                      <h3 className="text-warning">
                        {Object.values(labelerSubmissions).reduce((sum, stats) => 
                          sum + (stats.pending || 0), 0
                        )}
                      </h3>
                      <small className="text-muted">
                        Awaiting review
                      </small>
                    </Col>
                  </Row>
                </Card.Body>
              </Card>
            </Tab.Pane>
          </Tab.Content>
        </Tab.Container>
        
        {/* Adjust Performance Modal */}
        <AdjustPerformanceModal
          show={showAdjustModal}
          onHide={() => {
            setShowAdjustModal(false);
            setSelectedLabeler(null);
          }}
          labeler={selectedLabeler}
          onSuccess={handleAdjustmentSuccess}
        />
      </Container>
    </>
  );
};

export default LabelerStats;