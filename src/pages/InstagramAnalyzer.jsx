import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Container, 
  Card, 
  Table, 
  Button, 
  Badge, 
  Alert, 
  Spinner, 
  Modal, 
  Form, 
  Row, 
  Col,
  InputGroup,
  Dropdown,
  DropdownButton,
  Pagination,
  OverlayTrigger,
  Tooltip,
  Tabs,
  Tab,
  ProgressBar
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { useAuth } from '../contexts/AuthContext';
import { instagramAPI, instagramAnalyzerAppAPI, userAPI } from '../services/api';

const InstagramAnalyzer = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const statusPollingRef = useRef(null);
  
  // Redirect if not admin
  if (!isAdmin) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Alert variant="danger">
            <i className="bi bi-exclamation-triangle me-2"></i>
            You don't have permission to access this page. Admin or Super Admin access required.
          </Alert>
        </Container>
      </>
    );
  }

  // Existing state management
  const [tokens, setTokens] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  // Filter state
  const [statusFilter, setStatusFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // User names mapping state
  const [userNamesMap, setUserNamesMap] = useState({});
  
  // Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Form data for new OAuth token
  const [newTokenData, setNewTokenData] = useState({
    requested_by: user?.user_id || '',
    is_owner: true,
    access_token: '',
    analysis_note: ''
  });

  // New state for Instagram Analyzer App Status
  const [appStatus, setAppStatus] = useState({
    health: null,
    systemStatus: null,
    threads: null,
    runningThreads: null,
    failedThreads: null,
    loading: true,
    error: null,
    lastUpdated: null
  });

  const [statusRefreshInterval, setStatusRefreshInterval] = useState(30); // seconds
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Available statuses
  const analysisStates = [
    { value: 'on_queue', label: 'On Queue', variant: 'warning' },
    { value: 'in_progress', label: 'In Progress', variant: 'info' },
    { value: 'completed', label: 'Completed', variant: 'success' },
    { value: 'error', label: 'Error', variant: 'danger' }
  ];

  // Activity level badges
  const getActivityBadge = (level) => {
    const badges = {
      'idle': { variant: 'secondary', icon: 'pause-circle' },
      'active': { variant: 'success', icon: 'play-circle' },
      'high': { variant: 'warning', icon: 'lightning' }
    };
    const badge = badges[level] || badges.idle;
    return (
      <Badge bg={badge.variant}>
        <i className={`bi bi-${badge.icon} me-1`}></i>
        {level.charAt(0).toUpperCase() + level.slice(1)}
      </Badge>
    );
  };

  // Thread state badges
  const getThreadStateBadge = (state) => {
    const states = {
      'running': { variant: 'success', icon: 'play-fill' },
      'in_progress': { variant: 'info', icon: 'hourglass-split' },
      'completed': { variant: 'success', icon: 'check-circle' },
      'failed': { variant: 'danger', icon: 'x-circle' },
      'unknown': { variant: 'secondary', icon: 'question-circle' }
    };
    const stateInfo = states[state] || states.unknown;
    return (
      <Badge bg={stateInfo.variant}>
        <i className={`bi bi-${stateInfo.icon} me-1`}></i>
        {state.charAt(0).toUpperCase() + state.slice(1)}
      </Badge>
    );
  };

  useEffect(() => {
    fetchData();
    fetchAppStatus();
    
    // Set up auto-refresh for app status
    if (autoRefresh) {
      startStatusPolling();
    }
    
    return () => {
      if (statusPollingRef.current) {
        clearInterval(statusPollingRef.current);
      }
    };
  }, []);

  useEffect(() => {
    fetchTokens();
  }, [currentPage, itemsPerPage, statusFilter]);

  useEffect(() => {
    if (autoRefresh) {
      startStatusPolling();
    } else {
      stopStatusPolling();
    }
    
    return () => stopStatusPolling();
  }, [autoRefresh, statusRefreshInterval]);

  const startStatusPolling = () => {
    stopStatusPolling();
    statusPollingRef.current = setInterval(() => {
      fetchAppStatus(false); // Silent refresh
    }, statusRefreshInterval * 1000);
  };

  const stopStatusPolling = () => {
    if (statusPollingRef.current) {
      clearInterval(statusPollingRef.current);
      statusPollingRef.current = null;
    }
  };

  const fetchAppStatus = async (showLoading = true) => {
    try {
      if (showLoading) {
        setAppStatus(prev => ({ ...prev, loading: true, error: null }));
      }

      // Fetch all status data in parallel
      const [healthResponse, systemStatusResponse, threadsResponse, runningThreadsResponse, failedThreadsResponse] = await Promise.allSettled([
        instagramAnalyzerAppAPI.getHealth(false),
        instagramAnalyzerAppAPI.getStatus(),
        instagramAnalyzerAppAPI.getAnalysisThreads('all', false),
        instagramAnalyzerAppAPI.getRunningThreads(),
        instagramAnalyzerAppAPI.getFailedThreads(10, true)
      ]);

      const statusData = {
        health: healthResponse.status === 'fulfilled' ? healthResponse.value : null,
        systemStatus: systemStatusResponse.status === 'fulfilled' ? systemStatusResponse.value : null,
        threads: threadsResponse.status === 'fulfilled' ? threadsResponse.value : null,
        runningThreads: runningThreadsResponse.status === 'fulfilled' ? runningThreadsResponse.value : null,
        failedThreads: failedThreadsResponse.status === 'fulfilled' ? failedThreadsResponse.value : null,
        loading: false,
        error: null,
        lastUpdated: new Date().toISOString()
      };

      // Check for any critical errors
      const hasErrors = [healthResponse, systemStatusResponse].some(
        response => response.status === 'rejected'
      );

      if (hasErrors) {
        statusData.error = 'Some status information could not be retrieved';
      }

      setAppStatus(statusData);

    } catch (err) {
      console.error('Error fetching app status:', err);
      setAppStatus(prev => ({
        ...prev,
        loading: false,
        error: err.response?.data?.message || 'Failed to fetch analyzer app status'
      }));
    }
  };

  // Existing functions remain the same
  const fetchData = async () => {
    try {
      setLoading(true);
      
      const statsResponse = await instagramAPI.getQueueStatistics();
      if (statsResponse.status === 'success') {
        setStatistics(statsResponse.data);
      }
      
      await fetchTokens();
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load Instagram analyzer data');
    } finally {
      setLoading(false);
    }
  };

  const fetchTokens = async () => {
    try {
      setLoading(true);
      setError('');

      const params = {
        limit: itemsPerPage,
        offset: (currentPage - 1) * itemsPerPage
      };

      let response;
      if (statusFilter) {
        response = await instagramAPI.getTokensByStatus(statusFilter, params);
      } else {
        response = await instagramAPI.getTokens(params);
      }

      if (response.status === 'success') {
        const tokensData = response.data || [];
        setTokens(tokensData);

        if (response.meta?.pagination) {
          setTotalItems(response.meta.pagination.total);
          setTotalPages(Math.ceil(response.meta.pagination.total / itemsPerPage));
        }

        // Extract unique user IDs from tokens and fetch usernames
        if (tokensData.length > 0) {
          const userIds = [...new Set(tokensData.map(token => token.requested_by).filter(Boolean))];

          if (userIds.length > 0) {
            try {
              const userNamesResponse = await userAPI.getUserNames(userIds);

              if (userNamesResponse.status === 'success' && userNamesResponse.data?.user_names) {
                setUserNamesMap(prevMap => ({
                  ...prevMap,
                  ...userNamesResponse.data.user_names
                }));
              }
            } catch (userNameErr) {
              console.warn('Failed to fetch usernames:', userNameErr);
              // Continue without usernames - will fall back to showing user IDs
            }
          }
        }
      } else {
        setError(response.message || 'Failed to load tokens');
      }
    } catch (err) {
      console.error('Error fetching tokens:', err);
      setError(err.response?.data?.message || 'Failed to load tokens');
    } finally {
      setLoading(false);
    }
  };

  const handleAddToken = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    
    try {
      const response = await instagramAPI.addOAuthToQueue(newTokenData);
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: response.message || 'OAuth token added to queue successfully!' 
        });
        setShowAddModal(false);
        
        setNewTokenData({
          requested_by: user?.user_id || '',
          is_owner: true,
          access_token: '',
          analysis_note: ''
        });
        
        fetchData();
        fetchAppStatus(false); // Refresh app status too
      } else {
        setError(response.message || 'Failed to add token to queue');
      }
    } catch (err) {
      console.error('Error adding token:', err);
      setError(err.response?.data?.message || 'Failed to add token to queue');
    } finally {
      setSubmitting(false);
    }
  };

  // Existing helper functions remain the same
  const getStatusBadge = (state) => {
    const stateInfo = analysisStates.find(s => s.value === state) || 
                     { variant: 'secondary', label: state };
    return <Badge bg={stateInfo.variant}>{stateInfo.label}</Badge>;
  };

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1);
  };

  const handleStatusFilterChange = (status) => {
    setStatusFilter(status);
    setCurrentPage(1);
  };

  const filteredTokens = tokens.filter(token => {
    if (!searchTerm) return true;
    const searchLower = searchTerm.toLowerCase();
    return (
      token.token_id?.toLowerCase().includes(searchLower) ||
      token.requested_by?.toLowerCase().includes(searchLower) ||
      token.analysis_note?.toLowerCase().includes(searchLower) ||
      token.result_id?.toLowerCase().includes(searchLower)
    );
  });

  // Generate pagination items (existing code)
  const paginationItems = [];
  if (totalPages > 0) {
    paginationItems.push(
      <Pagination.First 
        key="first" 
        onClick={() => handlePageChange(1)}
        disabled={currentPage === 1}
      />
    );
    paginationItems.push(
      <Pagination.Prev 
        key="prev" 
        onClick={() => handlePageChange(currentPage - 1)}
        disabled={currentPage === 1}
      />
    );
    
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    
    if (endPage - startPage < 4) {
      startPage = Math.max(1, endPage - 4);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      paginationItems.push(
        <Pagination.Item 
          key={i} 
          active={i === currentPage}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </Pagination.Item>
      );
    }
    
    paginationItems.push(
      <Pagination.Next 
        key="next" 
        onClick={() => handlePageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      />
    );
    paginationItems.push(
      <Pagination.Last 
        key="last" 
        onClick={() => handlePageChange(totalPages)}
        disabled={currentPage === totalPages}
      />
    );
  }

  if (loading && !tokens.length && appStatus.loading) {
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
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>
            <i className="bi bi-instagram me-2"></i>
            Instagram Analyzer
          </h1>
          <Button 
            variant="primary" 
            onClick={() => setShowAddModal(true)}
          >
            <i className="bi bi-plus-circle me-2"></i>
            Add OAuth Token
          </Button>
        </div>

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

        {/* Instagram Analyzer App Status Section */}
        <Card className="mb-4">
          <Card.Header className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              <i className="bi bi-gear me-2"></i>
              Instagram Analyzer App Status
            </h5>
            <div className="d-flex align-items-center gap-2">
              <Form.Check
                type="switch"
                id="auto-refresh-switch"
                label="Auto Refresh"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
              />
              <Form.Select
                size="sm"
                value={statusRefreshInterval}
                onChange={(e) => setStatusRefreshInterval(parseInt(e.target.value))}
                disabled={!autoRefresh}
                style={{ width: 'auto' }}
              >
                <option value={10}>10s</option>
                <option value={30}>30s</option>
                <option value={60}>1m</option>
                <option value={300}>5m</option>
              </Form.Select>
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => fetchAppStatus(true)}
                disabled={appStatus.loading}
              >
                {appStatus.loading ? (
                  <Spinner size="sm" />
                ) : (
                  <i className="bi bi-arrow-clockwise"></i>
                )}
              </Button>
            </div>
          </Card.Header>
          <Card.Body>
            {appStatus.error && (
              <Alert variant="warning" className="mb-3">
                <i className="bi bi-exclamation-triangle me-2"></i>
                {appStatus.error}
              </Alert>
            )}

            <Tabs defaultActiveKey="overview" className="mb-3">
              {/* Overview Tab */}
              <Tab eventKey="overview" title="Overview">
                <Row>
                  {/* Health Status */}
                  <Col md={6}>
                    <Card className="h-100">
                      <Card.Header>
                        <h6 className="mb-0">
                          <i className="bi bi-heart-pulse me-2"></i>
                          Health Status
                        </h6>
                      </Card.Header>
                      <Card.Body>
                        {appStatus.health ? (
                          <>
                            <div className="d-flex align-items-center mb-3">
                              <Badge 
                                bg={appStatus.health.data?.is_healthy ? 'success' : 'danger'}
                                className="me-2"
                              >
                                {appStatus.health.data?.is_healthy ? 'Healthy' : 'Unhealthy'}
                              </Badge>
                              <small className="text-muted">
                                Main Thread: {appStatus.health.data?.main_thread_status || 'Unknown'}
                              </small>
                            </div>
                            <div>
                              <small>
                                <strong>Status:</strong> {appStatus.health.data?.app_status || 'Unknown'}
                              </small>
                            </div>
                            {appStatus.health.data?.last_checked && (
                              <div>
                                <small>
                                  <strong>Last Checked:</strong> {new Date(appStatus.health.data.last_checked).toLocaleString()}
                                </small>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-center py-3">
                            <Spinner size="sm" className="me-2" />
                            Loading health status...
                          </div>
                        )}
                      </Card.Body>
                    </Card>
                  </Col>

                  {/* System Status */}
                  <Col md={6}>
                    <Card className="h-100">
                      <Card.Header>
                        <h6 className="mb-0">
                          <i className="bi bi-cpu me-2"></i>
                          System Status
                        </h6>
                      </Card.Header>
                      <Card.Body>
                        {appStatus.systemStatus ? (
                          <>
                            <div className="d-flex align-items-center mb-3">
                              <Badge 
                                bg={appStatus.systemStatus.data?.overall_status === 'healthy' ? 'success' : 'warning'}
                                className="me-2"
                              >
                                {appStatus.systemStatus.data?.overall_status || 'Unknown'}
                              </Badge>
                              {appStatus.systemStatus.data?.activity_level && 
                                getActivityBadge(appStatus.systemStatus.data.activity_level)
                              }
                            </div>
                            {appStatus.systemStatus.data?.system_summary && (
                              <div>
                                <div>
                                  <small>
                                    <strong>Total Threads:</strong> {appStatus.systemStatus.data.system_summary.total_threads || 0}
                                  </small>
                                </div>
                                <div>
                                  <small>
                                    <strong>Active Threads:</strong> {appStatus.systemStatus.data.system_summary.active_threads || 0}
                                  </small>
                                </div>
                                <div>
                                  <small>
                                    <strong>Issues Detected:</strong> {appStatus.systemStatus.data.system_summary.issues_detected ? 'Yes' : 'No'}
                                  </small>
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-center py-3">
                            <Spinner size="sm" className="me-2" />
                            Loading system status...
                          </div>
                        )}
                      </Card.Body>
                    </Card>
                  </Col>
                </Row>

                {/* Thread Summary */}
                {appStatus.threads?.data?.summary && (
                  <Row className="mt-3">
                    <Col>
                      <Card>
                        <Card.Header>
                          <h6 className="mb-0">
                            <i className="bi bi-list-task me-2"></i>
                            Thread Summary
                          </h6>
                        </Card.Header>
                        <Card.Body>
                          <Row>
                            <Col md={3} className="text-center">
                              <h4 className="text-success">{appStatus.threads.data.summary.running || 0}</h4>
                              <small className="text-muted">Running</small>
                            </Col>
                            <Col md={3} className="text-center">
                              <h4 className="text-info">{appStatus.threads.data.summary.in_progress || 0}</h4>
                              <small className="text-muted">In Progress</small>
                            </Col>
                            <Col md={3} className="text-center">
                              <h4 className="text-success">{appStatus.threads.data.summary.completed || 0}</h4>
                              <small className="text-muted">Completed</small>
                            </Col>
                            <Col md={3} className="text-center">
                              <h4 className="text-danger">{appStatus.threads.data.summary.failed || 0}</h4>
                              <small className="text-muted">Failed</small>
                            </Col>
                          </Row>
                        </Card.Body>
                      </Card>
                    </Col>
                  </Row>
                )}
              </Tab>

              {/* Active Threads Tab */}
              <Tab eventKey="active" title={`Active Threads (${appStatus.runningThreads?.data?.total_active_threads || 0})`}>
                {appStatus.runningThreads?.data?.running_threads ? (
                  <Table responsive striped hover>
                    <thead>
                      <tr>
                        <th>Token ID</th>
                        <th>Thread</th>
                        <th>State</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(appStatus.runningThreads.data.running_threads).map(([tokenId, thread]) => (
                        <tr key={tokenId}>
                          <td><code>{tokenId}</code></td>
                          <td>{thread.thread}</td>
                          <td>{getThreadStateBadge(thread.state)}</td>
                          <td>
                            <Badge bg={thread.thread_running ? 'success' : 'secondary'}>
                              {thread.thread_running ? 'Running' : 'Stopped'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ) : (
                  <div className="text-center py-3">
                    <p className="text-muted mb-0">No active threads</p>
                  </div>
                )}
              </Tab>

              {/* Failed Threads Tab */}
              <Tab eventKey="failed" title={`Failed Threads (${appStatus.failedThreads?.data?.failed_threads_count || 0})`}>
                {appStatus.failedThreads?.data?.failed_threads && 
                 Object.keys(appStatus.failedThreads.data.failed_threads).length > 0 ? (
                  <Table responsive striped hover>
                    <thead>
                      <tr>
                        <th>Token ID</th>
                        <th>Thread</th>
                        <th>Error</th>
                        <th>Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(appStatus.failedThreads.data.failed_threads).map(([tokenId, thread]) => (
                        <tr key={tokenId}>
                          <td><code>{tokenId}</code></td>
                          <td>{thread.thread}</td>
                          <td>
                            <Badge bg="danger">Error</Badge>
                          </td>
                          <td>
                            {thread.error_message && (
                              <OverlayTrigger
                                placement="top"
                                overlay={<Tooltip>{thread.error_message}</Tooltip>}
                              >
                                <Badge bg="secondary" style={{ cursor: 'help' }}>
                                  View Error
                                </Badge>
                              </OverlayTrigger>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                ) : (
                  <div className="text-center py-3">
                    <p className="text-muted mb-0">No failed threads</p>
                  </div>
                )}
              </Tab>
            </Tabs>

            {appStatus.lastUpdated && (
              <div className="text-end">
                <small className="text-muted">
                  Last updated: {new Date(appStatus.lastUpdated).toLocaleString()}
                </small>
              </div>
            )}
          </Card.Body>
        </Card>

        {/* Existing Statistics Cards */}
        {statistics && (
          <Row className="mb-4">
            <Col md={3}>
              <Card className="stat-card">
                <Card.Body className="text-center">
                  <h5 className="text-muted">Total Tokens</h5>
                  <h2 className="mb-0">{statistics.total || 0}</h2>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="stat-card">
                <Card.Body className="text-center">
                  <h5 className="text-muted">In Queue</h5>
                  <h2 className="mb-0 text-warning">{statistics.by_state?.on_queue || 0}</h2>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="stat-card">
                <Card.Body className="text-center">
                  <h5 className="text-muted">In Progress</h5>
                  <h2 className="mb-0 text-info">{statistics.by_state?.in_progress || 0}</h2>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="stat-card">
                <Card.Body className="text-center">
                  <h5 className="text-muted">Completed</h5>
                  <h2 className="mb-0 text-success">{statistics.by_state?.completed || 0}</h2>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        )}

        {/* Existing Filters and Controls */}
        <Card className="mb-3">
          <Card.Body>
            <Row className="align-items-end">
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Filter by Status</Form.Label>
                  <Form.Select value={statusFilter} onChange={(e) => handleStatusFilterChange(e.target.value)}>
                    <option value="">All Statuses</option>
                    {analysisStates.map(state => (
                      <option key={state.value} value={state.value}>
                        {state.label}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Search</Form.Label>
                  <InputGroup>
                    <InputGroup.Text>
                      <i className="bi bi-search"></i>
                    </InputGroup.Text>
                    <Form.Control
                      type="text"
                      placeholder="Search tokens..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </InputGroup>
                </Form.Group>
              </Col>
              <Col md={2}>
                <Form.Group>
                  <Form.Label>Items per page</Form.Label>
                  <Form.Select value={itemsPerPage} onChange={handleItemsPerPageChange}>
                    <option value="10">10</option>
                    <option value="20">20</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={4} className="text-end">
                <div className="text-muted">
                  Showing {filteredTokens.length} of {totalItems} tokens
                </div>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Existing Tokens Table */}
        <Card>
          <Card.Header>
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">OAuth Tokens Queue</h5>
              <div>
                <Badge bg="secondary" className="me-2">
                  Page {currentPage} of {totalPages}
                </Badge>
              </div>
            </div>
          </Card.Header>
          <Card.Body className="p-0">
            <div className="table-responsive">
              <Table responsive striped hover className="mb-0">
                <thead>
                  <tr>
                    <th>Requested By</th>
                    <th>Status</th>
                    <th>Owner</th>
                    <th>Analysis Note</th>
                    <th>Requested At</th>
                    <th>Started At</th>
                    <th>Ended At</th>
                    <th>Result ID</th>
                    <th>Error</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTokens.map((token) => (
                    <tr key={token.token_id}>
                      <td>
                        {userNamesMap[token.requested_by] || token.requested_by}
                      </td>
                      <td>{getStatusBadge(token.analysis_state)}</td>
                      <td>
                        {token.is_owner ? (
                          <Badge bg="success">Owner</Badge>
                        ) : (
                          <Badge bg="secondary">Non-Owner</Badge>
                        )}
                      </td>
                      <td>
                        {token.analysis_note ? (
                          <OverlayTrigger
                            placement="top"
                            overlay={<Tooltip>{token.analysis_note}</Tooltip>}
                          >
                            <span className="text-truncate" style={{ maxWidth: '150px', display: 'inline-block' }}>
                              {token.analysis_note}
                            </span>
                          </OverlayTrigger>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        <small>{token.requested_at ? new Date(token.requested_at).toLocaleString() : '-'}</small>
                      </td>
                      <td>
                        <small>{token.started_at ? new Date(token.started_at).toLocaleString() : '-'}</small>
                      </td>
                      <td>
                        <small>{token.ended_at ? new Date(token.ended_at).toLocaleString() : '-'}</small>
                      </td>
                      <td>
                        {token.result_id ? (
                          <Button
                            variant="outline-primary"
                            size="sm"
                            onClick={() => {
                              // Prefer ig_user_id for consistent navigation, fallback to result_id
                              if (token.ig_user_id) {
                                navigate(`/instagram-result/user/${token.ig_user_id}`);
                              } else {
                                navigate(`/instagram-result/${token.result_id}`);
                              }
                            }}
                            title="View Analysis Result"
                          >
                            <i className="bi bi-eye me-1"></i>
                            View Result
                          </Button>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        {token.error ? (
                          <OverlayTrigger
                            placement="top"
                            overlay={<Tooltip>{token.error}</Tooltip>}
                          >
                            <Badge bg="danger" style={{ cursor: 'help' }}>
                              Error
                            </Badge>
                          </OverlayTrigger>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        <Button
                          variant="outline-info"
                          size="sm"
                          onClick={() => {
                            console.log('Token details:', token.token_id);
                          }}
                          title="View Details"
                        >
                          <i className="bi bi-info-circle"></i>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              
              {filteredTokens.length === 0 && (
                <div className="text-center py-3">
                  <p className="text-muted mb-0">No tokens found</p>
                </div>
              )}
            </div>
          </Card.Body>
          {totalPages > 1 && (
            <Card.Footer>
              <div className="d-flex justify-content-center">
                <Pagination>{paginationItems}</Pagination>
              </div>
            </Card.Footer>
          )}
        </Card>

        {/* Existing Add OAuth Token Modal */}
        <Modal show={showAddModal} onHide={() => setShowAddModal(false)} size="lg">
          <Modal.Header closeButton>
            <Modal.Title>Add OAuth Token to Queue</Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleAddToken}>
            <Modal.Body>
              {error && <Alert variant="danger">{error}</Alert>}
              
              <Form.Group className="mb-3">
                <Form.Label>Requested By (User ID) <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  type="text"
                  value={newTokenData.requested_by}
                  onChange={(e) => setNewTokenData({...newTokenData, requested_by: e.target.value})}
                  required
                  placeholder="User ID of requester"
                  readOnly
                />
                <Form.Text className="text-muted">
                  This is automatically set to your user ID
                </Form.Text>
              </Form.Group>
              
              <Form.Group className="mb-3">
                <Form.Label>Access Token <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={newTokenData.access_token}
                  onChange={(e) => setNewTokenData({...newTokenData, access_token: e.target.value})}
                  required
                  placeholder="Instagram OAuth access token (IGAABcdef...)"
                />
                <Form.Text className="text-muted">
                  Enter the Instagram OAuth access token to be analyzed
                </Form.Text>
              </Form.Group>
              
              <Form.Group className="mb-3">
                <Form.Check
                  type="checkbox"
                  id="is-owner-check"
                  label="Is Owner Account"
                  checked={newTokenData.is_owner}
                  onChange={(e) => setNewTokenData({...newTokenData, is_owner: e.target.checked})}
                />
                <Form.Text className="text-muted">
                  Check if this is the account owner's token (for more detailed analytics)
                </Form.Text>
              </Form.Group>
              
              <Form.Group className="mb-3">
                <Form.Label>Analysis Note</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={newTokenData.analysis_note}
                  onChange={(e) => setNewTokenData({...newTokenData, analysis_note: e.target.value})}
                  placeholder="Optional note about this analysis (e.g., client name, purpose)"
                />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowAddModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? (
                  <>
                    <Spinner size="sm" className="me-2" />
                    Adding to Queue...
                  </>
                ) : (
                  'Add to Queue'
                )}
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>
      </Container>
    </>
  );
};

export default InstagramAnalyzer;