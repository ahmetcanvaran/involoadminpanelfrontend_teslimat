import React, { useState, useEffect } from 'react';
import { 
  Row, Col, Card, Table, Button, Badge, Alert, Spinner,
  Form, ProgressBar, Accordion, InputGroup, Modal
} from 'react-bootstrap';
import { datasetAPI } from '../../../services/api';

const DownloadTab = ({ metadata, metadataFetched, fetchMetadata, isActive = false }) => {
  const [loading, setLoading] = useState(false);
  const [loadingTestResults, setLoadingTestResults] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [testDownloadingUrl, setTestDownloadingUrl] = useState(null);
  const [testDownloadResults, setTestDownloadResults] = useState([]);
  const [testDownloadRunning, setTestDownloadRunning] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [usersPerPage] = useState(50);
  const [expandedResult, setExpandedResult] = useState(null);
  
  // New download queue management state
  const [downloadList, setDownloadList] = useState([]);
  const [downloadStatus, setDownloadStatus] = useState(null);
  const [loadingDownloadList, setLoadingDownloadList] = useState(false);
  const [loadingDownloadStatus, setLoadingDownloadStatus] = useState(false);
  const [addingUsers, setAddingUsers] = useState(false);
  const [startingDownload, setStartingDownload] = useState(false);
  
  // User selection state
  const [selectedUsers, setSelectedUsers] = useState(new Set());
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [wasRunning, setWasRunning] = useState(false);
  
  // Quick add by count state
  const [quickAddCount, setQuickAddCount] = useState(50);
  const [addingByCount, setAddingByCount] = useState(false);
  const [addingAllUsers, setAddingAllUsers] = useState(false);
  const [clearingDownloadList, setClearingDownloadList] = useState(false);
  const [showClearConfirmModal, setShowClearConfirmModal] = useState(false);
  
  useEffect(() => {
    if (!metadataFetched) {
      setLoading(true);
      fetchMetadata().finally(() => setLoading(false));
    }
  }, [metadataFetched, fetchMetadata]);

  useEffect(() => {
    fetchTestDownloadResults();
    fetchDownloadList();
    fetchDownloadStatus();
  }, []);

  // Auto-refresh download status and list only when tab is active
  useEffect(() => {
    if (!isActive) return; // Don't poll if tab is not active
    
    const interval = setInterval(async () => {
      await fetchDownloadStatus();
      if (downloadStatus?.running) {
        await fetchDownloadList();
        // Also refresh metadata to update download stats during active downloads
        if (fetchMetadata) {
          await fetchMetadata();
        }
      }
    }, 5000); // Refresh every 5 seconds for more responsive updates

    return () => clearInterval(interval);
  }, [downloadStatus?.running, fetchMetadata, isActive]);

  // Handle download completion - refresh metadata when download finishes
  useEffect(() => {
    if (wasRunning && downloadStatus && !downloadStatus.running) {
      // Download just completed, refresh everything
      fetchDownloadList();
      fetchDownloadStatus(); // Explicitly refresh download status
      if (fetchMetadata) {
        fetchMetadata(); // This will update the main users table and refresh download stats
      }
      // Clear selected users after successful download
      setSelectedUsers(new Set());
      setMessage({
        type: 'success',
        text: 'Download completed! User statuses have been updated.'
      });
    }
    setWasRunning(downloadStatus?.running || false);
  }, [downloadStatus?.running, wasRunning, fetchMetadata]);

  const fetchTestDownloadResults = async () => {
    try {
      setLoadingTestResults(true);
      const response = await datasetAPI.getTestDownloadResults();
      
      if (response.data) {
        setTestDownloadResults(response.data.data || []);
        
        if (response.data.running === true) {
          setTestDownloadRunning(true);
          setMessage({ 
            type: 'warning', 
            text: 'A test download is currently running in the background. Please wait for it to complete before starting another one.' 
          });
        } else {
          setTestDownloadRunning(false);
        }
      }
    } catch (error) {
      console.error('Error fetching test download results:', error);
      setMessage({ 
        type: 'danger', 
        text: 'Failed to fetch test download results' 
      });
    } finally {
      setLoadingTestResults(false);
    }
  };

  // Fetch download list
  const fetchDownloadList = async () => {
    try {
      setLoadingDownloadList(true);
      const response = await datasetAPI.getDownloadList();
      
      if (response.status === 'success') {
        setDownloadList(response.data.users || []);
      }
    } catch (error) {
      console.error('Error fetching download list:', error);
      setMessage({ 
        type: 'danger', 
        text: 'Failed to fetch download list' 
      });
    } finally {
      setLoadingDownloadList(false);
    }
  };

  // Fetch download status
  const fetchDownloadStatus = async () => {
    try {
      setLoadingDownloadStatus(true);
      const response = await datasetAPI.getDownloadStatus();
      
      if (response.status === 'success') {
        setDownloadStatus(response.data);
      }
    } catch (error) {
      console.error('Error fetching download status:', error);
      // Don't show error message for status fetch failures to avoid spam
    } finally {
      setLoadingDownloadStatus(false);
    }
  };

  // Add selected users to download list
  const handleAddSelectedUsersToDownloadList = async () => {
    const selectedUserUrls = Array.from(selectedUsers);
    
    if (selectedUserUrls.length === 0) {
      setMessage({ type: 'warning', text: 'Please select users to add to the download list' });
      return;
    }

    try {
      setAddingUsers(true);
      
      const response = await datasetAPI.addToDownloadList(selectedUserUrls);
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: `Successfully added ${selectedUserUrls.length} users to the download list!` 
        });
        
        // Clear selections and close modal
        setSelectedUsers(new Set());
        setShowConfirmModal(false);
        
        // Refresh download list
        await fetchDownloadList();
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to add users to download list' 
        });
      }
    } catch (error) {
      console.error('Error adding users to download list:', error);
      setMessage({ 
        type: 'danger', 
        text: error.response?.data?.message || 'Failed to add users to download list' 
      });
    } finally {
      setAddingUsers(false);
    }
  };

  // Start download process
  const handleStartDownload = async () => {
    if (downloadStatus?.running) {
      setMessage({ 
        type: 'warning', 
        text: 'A download is already in progress' 
      });
      return;
    }

    const pendingUsers = downloadList.filter(u => !u.downloaded);
    if (pendingUsers.length === 0) {
      setMessage({ 
        type: 'warning', 
        text: 'No users in queue to download' 
      });
      return;
    }

    try {
      setStartingDownload(true);
      
      const response = await datasetAPI.startDownload();
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: `Download started successfully! Processing ${pendingUsers.length} users in the background.` 
        });
        
        // Refresh download status immediately to show running state
        await fetchDownloadStatus();
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to start download' 
        });
      }
    } catch (error) {
      console.error('Error starting download:', error);
      const errorMessage = error.response?.data?.message || 'Failed to start download';
      setMessage({ 
        type: 'danger', 
        text: errorMessage 
      });
    } finally {
      setStartingDownload(false);
    }
  };

  // Add users by count (quick add)
  const handleAddUsersByCount = async () => {
    if (!quickAddCount || quickAddCount < 1) {
      setMessage({ type: 'warning', text: 'Please enter a valid count (minimum 1)' });
      return;
    }

    if (quickAddCount > 1000) {
      setMessage({ type: 'warning', text: 'Maximum count is 1000 users at once' });
      return;
    }

    const availableUsers = Math.max(0, downloadStats.pending - downloadList.filter(u => !u.downloaded).length);
    if (quickAddCount > availableUsers) {
      setMessage({ 
        type: 'warning', 
        text: `Only ${availableUsers} users are available to add. Requested: ${quickAddCount}` 
      });
      return;
    }

    try {
      setAddingByCount(true);
      
      const response = await datasetAPI.addToDownloadListByCount(quickAddCount);
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: response.data?.message || `Successfully added ${quickAddCount} users to the download queue!` 
        });
        
        // Refresh download list to show new users
        await fetchDownloadList();
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to add users to download list' 
        });
      }
    } catch (error) {
      console.error('Error adding users by count:', error);
      setMessage({ 
        type: 'danger', 
        text: error.response?.data?.message || 'Failed to add users to download list' 
      });
    } finally {
      setAddingByCount(false);
    }
  };

  // Add all users to download list
  const handleAddAllUsers = async () => {
    setAddingAllUsers(true);
    setMessage({ type: '', text: '' });
    
    try {
      const response = await datasetAPI.addAllToDownloadList();
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: response.message || 'All users added to download list successfully'
        });
        
        // Refresh the download list to show the new additions
        await fetchDownloadList();
        
        // Refresh download stats
        await fetchMetadata();
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to add all users to download list' 
        });
      }
    } catch (error) {
      console.error('Error adding all users:', error);
      setMessage({ 
        type: 'danger', 
        text: error.response?.data?.message || 'Failed to add all users to download list' 
      });
    } finally {
      setAddingAllUsers(false);
    }
  };

  // Clear download list
  const handleClearDownloadList = async () => {
    setClearingDownloadList(true);
    setMessage({ type: '', text: '' });
    
    try {
      const response = await datasetAPI.clearDownloadList();
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: response.message || 'Download list cleared successfully'
        });
        
        // Refresh the download list to show it's empty
        await fetchDownloadList();
        
        // Refresh download stats
        await fetchMetadata();
        
        // Close the confirmation modal
        setShowClearConfirmModal(false);
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to clear download list' 
        });
      }
    } catch (error) {
      console.error('Error clearing download list:', error);
      setMessage({ 
        type: 'danger', 
        text: error.response?.data?.message || 'Failed to clear download list' 
      });
    } finally {
      setClearingDownloadList(false);
    }
  };

  const handleStartTestDownload = async (user) => {
    if (testDownloadRunning) {
      setMessage({ 
        type: 'warning', 
        text: 'A test download is already running. Please wait for it to complete before starting another one.' 
      });
      return;
    }

    try {
      setTestDownloadingUrl(user.ig_url);
      setMessage({ type: '', text: '' });
      
      const response = await datasetAPI.startTestDownload(user.ig_url);
      
      if (response.data === false) {
        setMessage({ 
          type: 'warning', 
          text: 'A test download is already running in the background. Please wait for it to complete.' 
        });
        setTestDownloadRunning(true);
      } else {
        setMessage({ 
          type: 'success', 
          text: `Test download started for ${user.ig_url}` 
        });
        setTestDownloadRunning(true);
        
        setTimeout(() => {
          fetchTestDownloadResults();
        }, 2000);
      }
      
    } catch (error) {
      console.error('Error starting test download:', error);
      setMessage({ 
        type: 'danger', 
        text: error.response?.data?.message || 'Failed to start test download' 
      });
    } finally {
      setTestDownloadingUrl(null);
    }
  };

  // Handle individual user selection
  const handleUserSelect = (igUrl) => {
    const newSelectedUsers = new Set(selectedUsers);
    if (newSelectedUsers.has(igUrl)) {
      newSelectedUsers.delete(igUrl);
    } else {
      newSelectedUsers.add(igUrl);
    }
    setSelectedUsers(newSelectedUsers);
  };

  // Handle select all users on current page
  const handleSelectAllUsers = () => {
    const currentPageUserUrls = paginatedUsers.map(user => user.ig_url);
    const newSelectedUsers = new Set(selectedUsers);
    
    // Check if all current page users are selected
    const allCurrentPageSelected = currentPageUserUrls.every(url => selectedUsers.has(url));
    
    if (allCurrentPageSelected) {
      // Deselect all current page users
      currentPageUserUrls.forEach(url => newSelectedUsers.delete(url));
    } else {
      // Select all current page users (only those not already downloaded and not in download queue)
      currentPageUserUrls.forEach(url => {
        const user = paginatedUsers.find(u => u.ig_url === url);
        const inDownloadQueue = downloadList.some(du => du.ig_url === url);
        
        // Only add to selection if not downloaded and not in download queue
        if (!user.downloaded && !inDownloadQueue) {
          newSelectedUsers.add(url);
        }
      });
    }
    
    setSelectedUsers(newSelectedUsers);
  };

  // Clear all selections
  const handleClearSelection = () => {
    setSelectedUsers(new Set());
  };

  const calculateDownloadStats = () => {
    if (!metadata?.users) return { total: 0, downloaded: 0, pending: 0, percentage: 0 };
    
    const total = metadata.users.length;
    const downloaded = metadata.users.filter(u => u.downloaded).length;
    const pending = total - downloaded;
    const percentage = total > 0 ? ((downloaded / total) * 100).toFixed(1) : 0;
    
    return { total, downloaded, pending, percentage };
  };

  const getFilteredUsers = () => {
    if (!metadata?.users) return [];
    
    return metadata.users.filter(user => 
      !searchTerm || 
      user.ig_url?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.subcategory?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const getPaginatedUsers = () => {
    const filteredUsers = getFilteredUsers();
    const indexOfLastUser = currentPage * usersPerPage;
    const indexOfFirstUser = indexOfLastUser - usersPerPage;
    return filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  };

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  const isResultSuccessful = (result) => {
    return result.posts && result.posts.length > 0 && result.followers !== undefined;
  };

  const getStatusBadgeVariant = (result) => {
    if (isResultSuccessful(result)) {
      return 'success';
    } else if (result.error || result.errors?.length > 0) {
      return 'danger';
    } else {
      return 'warning';
    }
  };

  const getStatusText = (result) => {
    if (isResultSuccessful(result)) {
      return 'Success';
    } else if (result.error || result.errors?.length > 0) {
      return 'Failed';
    } else {
      return 'Incomplete';
    }
  };

  // Get selected users data for confirmation modal
  const getSelectedUsersData = () => {
    return Array.from(selectedUsers).map(url => 
      metadata?.users?.find(user => user.ig_url === url)
    ).filter(Boolean);
  };

  // Check if user can be selected (not downloaded and not in download queue)
  const canSelectUser = (user) => {
    return true;
    /*
    const inDownloadQueue = downloadList.some(du => du.ig_url === user.ig_url);
    return !user.downloaded && !inDownloadQueue;
    */
  };

  const downloadStats = calculateDownloadStats();
  const filteredUsers = getFilteredUsers();
  const paginatedUsers = getPaginatedUsers();
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);
  const selectableUsersOnPage = paginatedUsers.filter(canSelectUser);
  const selectedUsersOnPage = selectableUsersOnPage.filter(user => selectedUsers.has(user.ig_url));
  const availableUsersForQuickAdd = Math.max(0, downloadStats.pending - downloadList.filter(u => !u.downloaded).length);
  const quickAddExceedsAvailable = quickAddCount > availableUsersForQuickAdd;

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" />
        <p className="mt-2">Loading metadata...</p>
      </div>
    );
  }

  return (
    <>
      {message.text && (
        <Alert 
          variant={message.type} 
          dismissible 
          onClose={() => setMessage({ type: '', text: '' })}
        >
          {message.text}
        </Alert>
      )}

      {/* Download Status Overview */}
      <Row className="mb-4">
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Download Status Overview</h5>
            </Card.Header>
            <Card.Body>
              <Row>
                <Col md={6} className="text-center mb-3">
                  <h3>{downloadStats.total}</h3>
                  <p className="text-muted mb-0">Total Users</p>
                </Col>
                <Col md={6} className="text-center mb-3">
                  <h3 className="text-success">{downloadStats.downloaded}</h3>
                  <p className="text-muted mb-0">Downloaded</p>
                </Col>
                <Col md={6} className="text-center">
                  <h3 className="text-warning">{downloadStats.pending}</h3>
                  <p className="text-muted mb-0">Pending</p>
                </Col>
                <Col md={6} className="text-center">
                  <h3 className="text-info">{downloadStats.percentage}%</h3>
                  <p className="text-muted mb-0">Complete</p>
                </Col>
              </Row>
              <ProgressBar 
                now={downloadStats.percentage} 
                variant="success"
                label={`${downloadStats.percentage}%`}
                className="mt-3"
              />
            </Card.Body>
          </Card>
        </Col>

        {/* Download Queue Status */}
        <Col md={6}>
          <Card>
            <Card.Header>
              <div className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">Download Queue Status</h5>
                <Button 
                  variant="outline-secondary" 
                  size="sm"
                  onClick={fetchDownloadStatus}
                  disabled={loadingDownloadStatus}
                >
                  {loadingDownloadStatus ? (
                    <Spinner animation="border" size="sm" />
                  ) : (
                    <i className="bi bi-arrow-clockwise"></i>
                  )}
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {downloadStatus ? (
                <>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <span>Status:</span>
                    <Badge bg={downloadStatus.running ? 'warning' : downloadStatus.status ? 'info' : 'secondary'}>
                      {downloadStatus.running ? 'Running' : downloadStatus.status || 'Idle'}
                    </Badge>
                  </div>
                  
                  {downloadStatus.running && downloadStatus.data?.progress && (
                    <div className="mb-3">
                      <div className="d-flex justify-content-between mb-1">
                        <small>Progress:</small>
                        <small>{downloadStatus.data.progress.completed || 0} / {downloadStatus.data.progress.total || 0}</small>
                      </div>
                      <ProgressBar 
                        now={(downloadStatus.data.progress.completed / downloadStatus.data.progress.total * 100) || 0} 
                        variant="info"
                        style={{ height: '15px' }}
                      />
                    </div>
                  )}

                  {downloadStatus.data?.current_user && (
                    <div className="mb-2">
                      <small className="text-muted">Currently processing:</small>
                      <div className="small">{downloadStatus.data.current_user}</div>
                    </div>
                  )}

                  {downloadStatus.errors && downloadStatus.errors.length > 0 && (
                    <div>
                      <small className="text-danger">Recent Errors: {downloadStatus.errors.length}</small>
                      <div className="small text-danger" style={{ maxHeight: '60px', overflowY: 'auto' }}>
                        {downloadStatus.errors.slice(0, 3).map((error, idx) => (
                          <div key={idx}>{error}</div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-center">
                  <p className="text-muted mb-0">Loading status...</p>
                </div>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* User Selection Controls */}
      {selectedUsers.size > 0 && (
        <Alert variant="primary" className="mb-4">
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <i className="bi bi-check-circle me-2"></i>
              <strong>{selectedUsers.size} users selected</strong>
              {selectedUsers.size > 0 && (
                <span className="ms-2">
                  Ready to add to download queue
                </span>
              )}
            </div>
            <div className="d-flex gap-2">
              <Button 
                variant="success" 
                size="sm"
                onClick={() => setShowConfirmModal(true)}
                disabled={selectedUsers.size === 0}
              >
                <i className="bi bi-download me-2"></i>
                Add {selectedUsers.size} to Queue
              </Button>
              <Button 
                variant="outline-secondary" 
                size="sm"
                onClick={handleClearSelection}
              >
                <i className="bi bi-x-circle me-2"></i>
                Clear Selection
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {/* Quick Actions Section */}
      <Card className="mb-4">
        <Card.Header>
          <h5 className="mb-0">
            <i className="bi bi-lightning-charge me-2"></i>
            Quick Actions
          </h5>
        </Card.Header>
        <Card.Body>
          <Row className="align-items-end">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Add Next Available Users</Form.Label>
                <Form.Text className="text-muted d-block mb-2">
                  Automatically add the next available users (not downloaded and not in queue) to the download list
                </Form.Text>
                <InputGroup>
                  <Form.Control
                    type="number"
                    min="1"
                    max="1000"
                    value={quickAddCount}
                    onChange={(e) => setQuickAddCount(parseInt(e.target.value) || 0)}
                    placeholder="Enter number of users"
                    disabled={addingByCount}
                    className={quickAddExceedsAvailable ? 'is-invalid' : ''}
                  />
                  <InputGroup.Text>users</InputGroup.Text>
                  {quickAddExceedsAvailable && (
                    <div className="invalid-feedback">
                      Only {availableUsersForQuickAdd} users available
                    </div>
                  )}
                </InputGroup>
                <div className="mt-2">
                  <div className="d-flex gap-1 flex-wrap">
                    <small className="text-muted me-2">Quick select:</small>
                    {[25, 50, 100, 250, 500].map(count => (
                      <Button
                        key={count}
                        variant={count > availableUsersForQuickAdd ? "outline-danger" : "outline-secondary"}
                        size="sm"
                        onClick={() => setQuickAddCount(count)}
                        disabled={addingByCount || count > availableUsersForQuickAdd}
                        className="py-0 px-2"
                        title={count > availableUsersForQuickAdd ? `Only ${availableUsersForQuickAdd} users available` : `Set count to ${count}`}
                      >
                        {count}
                      </Button>
                    ))}
                    {availableUsersForQuickAdd > 0 && availableUsersForQuickAdd <= 1000 && (
                      <Button
                        variant="outline-success"
                        size="sm"
                        onClick={() => setQuickAddCount(availableUsersForQuickAdd)}
                        disabled={addingByCount}
                        className="py-0 px-2"
                        title={`Add all ${availableUsersForQuickAdd} available users`}
                      >
                        Max ({availableUsersForQuickAdd})
                      </Button>
                    )}
                  </div>
                </div>
              </Form.Group>
            </Col>
            <Col md={6}>
              <div className="d-flex gap-2 align-items-center">
                <Button
                  variant={quickAddExceedsAvailable ? "outline-danger" : "primary"}
                  onClick={handleAddUsersByCount}
                  disabled={addingByCount || !quickAddCount || quickAddCount < 1 || quickAddExceedsAvailable}
                  title={quickAddExceedsAvailable ? `Only ${availableUsersForQuickAdd} users available` : ''}
                >
                  {addingByCount ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Adding...
                    </>
                  ) : quickAddExceedsAvailable ? (
                    <>
                      <i className="bi bi-exclamation-triangle me-2"></i>
                      Not Available
                    </>
                  ) : (
                    <>
                      <i className="bi bi-plus-circle me-2"></i>
                      Add {quickAddCount || 0} Users
                    </>
                  )}
                </Button>
                <Button
                  variant="success"
                  onClick={handleAddAllUsers}
                  disabled={addingAllUsers || addingByCount || availableUsersForQuickAdd === 0}
                  title="Add all available users to download list"
                >
                  {addingAllUsers ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Adding All...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-plus-square me-2"></i>
                      Add All Users
                    </>
                  )}
                </Button>
                <Button
                  variant="danger"
                  onClick={() => setShowClearConfirmModal(true)}
                  disabled={clearingDownloadList || addingByCount || addingAllUsers || downloadList.length === 0}
                  title="Clear all users from download list"
                >
                  {clearingDownloadList ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />
                      Clearing...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-trash me-2"></i>
                      Clear List
                    </>
                  )}
                </Button>
                <div className="text-muted small">
                  <div className={availableUsersForQuickAdd === 0 ? 'text-warning' : ''}>
                    <strong>Available:</strong> {availableUsersForQuickAdd}
                  </div>
                  <div>
                    <strong>In Queue:</strong> {downloadList.filter(u => !u.downloaded).length}
                  </div>
                </div>
              </div>
            </Col>
          </Row>
          
          {availableUsersForQuickAdd === 0 ? (
            <Alert variant="warning" className="mt-3 mb-0">
              <small>
                <i className="bi bi-exclamation-triangle me-2"></i>
                <strong>No users available for quick add:</strong> 
                All users are either already downloaded or already in the download queue. 
                You can still manually select specific users from the table below if needed.
              </small>
            </Alert>
          ) : (
            <Alert variant="light" className="mt-3 mb-0">
              <small>
                <i className="bi bi-info-circle me-2"></i>
                <strong>Quick Add vs Manual Selection:</strong> 
                Use quick add to automatically select the next available users, or manually select specific users from the table below.
                Quick add will choose users that haven't been downloaded and aren't already in the queue.
              </small>
            </Alert>
          )}
        </Card.Body>
      </Card>

      {/* Download Queue Management */}
      <Card className="mb-4">
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Download Queue Management</h5>
            <div className="d-flex gap-2">
              <Button 
                variant="success" 
                size="sm"
                onClick={handleStartDownload}
                disabled={startingDownload || downloadStatus?.running || downloadList.filter(u => !u.downloaded).length === 0}
                title={
                  downloadStatus?.running 
                    ? "Download is already running"
                    : downloadList.filter(u => !u.downloaded).length === 0
                    ? "No users in queue to download"
                    : `Start downloading ${downloadList.filter(u => !u.downloaded).length} queued users`
                }
              >
                {startingDownload ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Starting...
                  </>
                ) : (
                  <>
                    <i className="bi bi-play-circle me-2"></i>
                    Start Download
                    {downloadList.filter(u => !u.downloaded).length > 0 && (
                      <Badge bg="light" text="dark" className="ms-2">
                        {downloadList.filter(u => !u.downloaded).length}
                      </Badge>
                    )}
                  </>
                )}
              </Button>
              <Button 
                variant="outline-secondary" 
                size="sm"
                onClick={fetchDownloadList}
                disabled={loadingDownloadList}
              >
                {loadingDownloadList ? (
                  <Spinner animation="border" size="sm" />
                ) : (
                  <i className="bi bi-arrow-clockwise"></i>
                )}
              </Button>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          {loadingDownloadList ? (
            <div className="text-center py-3">
              <Spinner animation="border" />
              <p className="mt-2">Loading download queue...</p>
            </div>
          ) : (
            <>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span>Queue Status:</span>
                <div>
                  <Badge bg="primary" className="me-2">
                    {downloadList.filter(u => !u.downloaded).length} Pending
                  </Badge>
                  <Badge bg="success">
                    {downloadList.filter(u => u.downloaded).length} Completed
                  </Badge>
                </div>
              </div>

              {/* Download Instructions/Status */}
              {downloadStatus?.running ? (
                <Alert variant="info" className="mb-3">
                  <i className="bi bi-info-circle me-2"></i>
                  <strong>Download in Progress:</strong> The system is currently processing users from the download queue. 
                  Monitor the progress in the "Download Queue Status" section above.
                </Alert>
              ) : downloadList.filter(u => !u.downloaded).length === 0 ? (
                <Alert variant="secondary" className="mb-3">
                  <i className="bi bi-inbox me-2"></i>
                  <strong>Queue Empty:</strong> Add users to the download queue from the table below, then click "Start Download" to begin processing.
                </Alert>
              ) : (
                <Alert variant="success" className="mb-3">
                  <i className="bi bi-check-circle me-2"></i>
                  <strong>Ready to Download:</strong> {downloadList.filter(u => !u.downloaded).length} users are queued and ready for download. 
                  Click "Start Download" to begin processing.
                </Alert>
              )}

              {downloadList.length === 0 ? (
                <div className="text-center py-3">
                  <p className="text-muted">No users in download queue</p>
                </div>
              ) : (
                <div className="table-responsive">
                  <Table responsive striped hover size="sm">
                    <thead>
                      <tr>
                        <th>Instagram URL</th>
                        <th>Category</th>
                        <th>Subcategory</th>
                        <th>Status</th>
                        <th>Downloaded At</th>
                        <th>Batch ID</th>
                      </tr>
                    </thead>
                    <tbody>
                      {downloadList.slice(0, 100).map((user, index) => (
                        <tr key={index}>
                          <td>
                            <a href={user.ig_url} target="_blank" rel="noopener noreferrer">
                              {user.ig_url.length > 40 ? user.ig_url.substring(0, 40) + '...' : user.ig_url}
                            </a>
                          </td>
                          <td>
                            {user.category && (
                              <Badge bg="info" className="badge-category">
                                {user.category}
                              </Badge>
                            )}
                          </td>
                          <td>{user.subcategory || 'N/A'}</td>
                          <td>
                            <Badge bg={user.downloaded ? 'success' : 'secondary'}>
                              {user.downloaded ? 'Downloaded' : 'Pending'}
                            </Badge>
                          </td>
                          <td>
                            {user.downloaded_at ? new Date(user.downloaded_at).toLocaleDateString() : '-'}
                          </td>
                          <td>
                            {user.downloaded_batch_id ? (
                              <code style={{ fontSize: '0.7rem' }}>
                                {user.downloaded_batch_id.substring(0, 8)}...
                              </code>
                            ) : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  {downloadList.length > 100 && (
                    <div className="text-center text-muted small">
                      Showing first 100 users. Total: {downloadList.length}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </Card.Body>
      </Card>

      {/* Test Download Results */}
      <Card className="mb-4">
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Test Download Results ({testDownloadResults.length})</h5>
            <div className="d-flex gap-2">
              {testDownloadRunning && (
                <Badge bg="warning">Test Running</Badge>
              )}
              <Button 
                variant="outline-secondary"
                size="sm"
                onClick={fetchTestDownloadResults}
                disabled={loadingTestResults}
              >
                {loadingTestResults ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Refreshing...
                  </>
                ) : (
                  <>
                    <i className="bi bi-arrow-clockwise me-2"></i>
                    Refresh Test Results
                  </>
                )}
              </Button>
            </div>
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          {testDownloadResults.length === 0 ? (
            <div className="text-center py-4">
              <p className="text-muted">No test download results available</p>
            </div>
          ) : (
            <div className="table-responsive">
              <Table responsive striped hover className="mb-0">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Instagram URL</th>
                    <th>Status</th>
                    <th>Followers</th>
                    <th>Posts Count</th>
                    <th>Engagement</th>
                    <th>Timestamp</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {testDownloadResults.map((result, index) => (
                    <React.Fragment key={index}>
                      <tr>
                        <td>
                          <strong>@{result.account}</strong>
                          {result.full_name && (
                            <div className="small text-muted">{result.full_name}</div>
                          )}
                        </td>
                        <td>
                          <a href={result.url} target="_blank" rel="noopener noreferrer">
                            {result.url}
                          </a>
                        </td>
                        <td>
                          <Badge bg={getStatusBadgeVariant(result)}>
                            {getStatusText(result)}
                          </Badge>
                          {result.is_verified && (
                            <Badge bg="primary" className="ms-1">Verified</Badge>
                          )}
                          {result.is_private && (
                            <Badge bg="warning" className="ms-1">Private</Badge>
                          )}
                        </td>
                        <td>
                          {result.followers ? result.followers.toLocaleString() : 'N/A'}
                        </td>
                        <td>
                          {result.posts_count || result.posts?.length || 'N/A'}
                        </td>
                        <td>
                          {result.avg_engagement ? (result.avg_engagement * 100).toFixed(3) + '%' : 'N/A'}
                        </td>
                        <td>
                          {result.timestamp ? new Date(result.timestamp).toLocaleString() : 'N/A'}
                        </td>
                        <td>
                          <Button
                            variant="outline-info"
                            size="sm"
                            onClick={() => setExpandedResult(expandedResult === index ? null : index)}
                          >
                            {expandedResult === index ? (
                              <>
                                <i className="bi bi-chevron-up me-1"></i>
                                Hide Details
                              </>
                            ) : (
                              <>
                                <i className="bi bi-chevron-down me-1"></i>
                                Show Details
                              </>
                            )}
                          </Button>
                        </td>
                      </tr>
                      {expandedResult === index && (
                        <tr>
                          <td colSpan="8">
                            <Card className="m-2">
                              <Card.Body>
                                <Row>
                                  <Col md={6}>
                                    <h6>Profile Information</h6>
                                    <ul className="list-unstyled small">
                                      <li><strong>Full Name:</strong> {result.full_name || 'N/A'}</li>
                                      <li><strong>Biography:</strong> {result.biography || 'N/A'}</li>
                                      <li><strong>Following:</strong> {result.following?.toLocaleString() || 'N/A'}</li>
                                      <li><strong>Business Account:</strong> {result.is_business_account ? 'Yes' : 'No'}</li>
                                      <li><strong>Professional Account:</strong> {result.is_professional_account ? 'Yes' : 'No'}</li>
                                      <li><strong>Has Channel:</strong> {result.has_channel ? 'Yes' : 'No'}</li>
                                      <li><strong>Highlights Count:</strong> {result.highlights_count || 'N/A'}</li>
                                    </ul>
                                  </Col>
                                  <Col md={6}>
                                    <h6>Recent Posts ({result.posts?.length || 0})</h6>
                                    {result.posts && result.posts.length > 0 ? (
                                      <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                                        {result.posts.slice(0, 5).map((post, postIndex) => (
                                          <div key={postIndex} className="border-bottom py-2 small">
                                            <div>
                                              <strong>Type:</strong> {post.content_type} | 
                                              <strong> Likes:</strong> {post.likes?.toLocaleString() || 'N/A'} | 
                                              <strong> Date:</strong> {post.datetime ? new Date(post.datetime).toLocaleDateString() : 'N/A'}
                                            </div>
                                            {post.caption && (
                                              <div className="text-muted mt-1" style={{ maxHeight: '40px', overflow: 'hidden' }}>
                                                {post.caption.length > 100 ? post.caption.substring(0, 100) + '...' : post.caption}
                                              </div>
                                            )}
                                            {post.url && (
                                              <a href={post.url} target="_blank" rel="noopener noreferrer" className="small">
                                                View Post
                                              </a>
                                            )}
                                          </div>
                                        ))}
                                        {result.posts.length > 5 && (
                                          <div className="text-muted small mt-2">
                                            ... and {result.posts.length - 5} more posts
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      <p className="text-muted small">No posts available</p>
                                    )}
                                  </Col>
                                </Row>
                                {result.related_accounts && result.related_accounts.length > 0 && (
                                  <Row className="mt-3">
                                    <Col>
                                      <h6>Related Accounts ({result.related_accounts.length})</h6>
                                      <div className="d-flex flex-wrap gap-1">
                                        {result.related_accounts.slice(0, 10).map((account, accountIndex) => (
                                          <Badge key={accountIndex} bg="secondary" className="small">
                                            @{account.user_name}
                                          </Badge>
                                        ))}
                                        {result.related_accounts.length > 10 && (
                                          <Badge bg="light" text="dark" className="small">
                                            +{result.related_accounts.length - 10} more
                                          </Badge>
                                        )}
                                      </div>
                                    </Col>
                                  </Row>
                                )}
                              </Card.Body>
                            </Card>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Users Table with Selection */}
      <Card>
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Dataset Users ({filteredUsers.length})</h5>
            <Form.Control
              type="text"
              placeholder="Search users..."
              size="sm"
              style={{ width: '250px' }}
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          {/* Bulk Selection Controls */}
          {selectableUsersOnPage.length > 0 && (
            <div className="p-3 bg-light border-bottom">
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <Form.Check
                    type="checkbox"
                    label={`Select all on page (${selectableUsersOnPage.length} selectable)`}
                    checked={selectedUsersOnPage.length === selectableUsersOnPage.length && selectableUsersOnPage.length > 0}
                    indeterminate={selectedUsersOnPage.length > 0 && selectedUsersOnPage.length < selectableUsersOnPage.length}
                    onChange={handleSelectAllUsers}
                  />
                  <small className="text-muted">
                    Only users not yet downloaded and not in queue can be selected
                  </small>
                </div>
                {selectedUsers.size > 0 && (
                  <Badge bg="primary" pill>
                    {selectedUsers.size} selected
                  </Badge>
                )}
              </div>
            </div>
          )}

          <div className="table-responsive">
            <Table responsive striped hover className="mb-0">
              <thead>
                <tr>
                  <th width="50">
                    <i className="bi bi-check-square"></i>
                  </th>
                  <th>#</th>
                  <th>Instagram URL</th>
                  <th>Category</th>
                  <th>Subcategory</th>
                  <th>Downloaded</th>
                  <th>In Queue</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedUsers.map((user, index) => {
                  const globalIndex = (currentPage - 1) * usersPerPage + index + 1;
                  const isSelected = selectedUsers.has(user.ig_url);
                  const canSelect = canSelectUser(user);
                  const inQueue = downloadList.some(du => du.ig_url === user.ig_url);
                  
                  return (
                    <tr key={index} className={isSelected ? 'table-info' : ''}>
                      <td>
                        <Form.Check
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleUserSelect(user.ig_url)}
                          disabled={!canSelect}
                        />
                      </td>
                      <td>{globalIndex}</td>
                      <td>
                        <a href={user.ig_url} target="_blank" rel="noopener noreferrer">
                          {user.ig_url}
                        </a>
                      </td>
                      <td>
                        <Badge bg="info" className="badge-category">
                          {user.category || 'N/A'}
                        </Badge>
                      </td>
                      <td>{user.subcategory || 'N/A'}</td>
                      <td>
                        {user.downloaded ? (
                          <Badge bg="success">Yes</Badge>
                        ) : (
                          <Badge bg="secondary">No</Badge>
                        )}
                      </td>
                      <td>
                        {inQueue ? (
                          <Badge bg="warning">In Queue</Badge>
                        ) : (
                          <Badge bg="light" text="dark">-</Badge>
                        )}
                      </td>
                      <td>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          onClick={() => handleStartTestDownload(user)}
                          disabled={testDownloadingUrl === user.ig_url || testDownloadRunning}
                        >
                          {testDownloadingUrl === user.ig_url ? (
                            <>
                              <Spinner animation="border" size="sm" className="me-1" />
                              Testing...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-download me-1"></i>
                              Test
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="d-flex justify-content-center align-items-center py-3">
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => handlePageChange(1)}
                disabled={currentPage === 1}
                className="me-2"
              >
                First
              </Button>
              
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="me-2"
              >
                Previous
              </Button>
              
              <div className="d-flex align-items-center mx-3">
                <span className="me-2">Page</span>
                <Form.Select
                  size="sm"
                  value={currentPage}
                  onChange={(e) => handlePageChange(parseInt(e.target.value))}
                  style={{ width: 'auto' }}
                >
                  {[...Array(totalPages)].map((_, index) => (
                    <option key={index + 1} value={index + 1}>
                      {index + 1}
                    </option>
                  ))}
                </Form.Select>
                <span className="ms-2">of {totalPages}</span>
              </div>
              
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="ms-2"
              >
                Next
              </Button>
              
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={() => handlePageChange(totalPages)}
                disabled={currentPage === totalPages}
                className="ms-2"
              >
                Last
              </Button>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Confirmation Modal */}
      <Modal show={showConfirmModal} onHide={() => setShowConfirmModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Confirm Add to Download Queue</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Alert variant="info">
            <i className="bi bi-info-circle me-2"></i>
            You are about to add <strong>{selectedUsers.size} users</strong> to the download queue.
          </Alert>
          
          <h6>Selected Users Preview:</h6>
          <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
            <Table responsive striped size="sm">
              <thead>
                <tr>
                  <th>Instagram URL</th>
                  <th>Category</th>
                  <th>Subcategory</th>
                </tr>
              </thead>
              <tbody>
                {getSelectedUsersData().slice(0, 50).map((user, index) => (
                  <tr key={index}>
                    <td>
                      <a href={user.ig_url} target="_blank" rel="noopener noreferrer">
                        {user.ig_url.length > 40 ? user.ig_url.substring(0, 40) + '...' : user.ig_url}
                      </a>
                    </td>
                    <td>
                      <Badge bg="info" size="sm">
                        {user.category || 'N/A'}
                      </Badge>
                    </td>
                    <td>{user.subcategory || 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            {getSelectedUsersData().length > 50 && (
              <div className="text-center text-muted small">
                ... and {getSelectedUsersData().length - 50} more users
              </div>
            )}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowConfirmModal(false)} disabled={addingUsers}>
            Cancel
          </Button>
          <Button 
            variant="primary" 
            onClick={handleAddSelectedUsersToDownloadList}
            disabled={addingUsers}
          >
            {addingUsers ? (
              <>
                <Spinner size="sm" className="me-2" />
                Adding Users...
              </>
            ) : (
              <>
                <i className="bi bi-plus-circle me-2"></i>
                Add {selectedUsers.size} Users to Queue
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Clear Download List Confirmation Modal */}
      <Modal show={showClearConfirmModal} onHide={() => setShowClearConfirmModal(false)}>
        <Modal.Header closeButton>
          <Modal.Title>
            <i className="bi bi-exclamation-triangle text-danger me-2"></i>
            Confirm Clear Download List
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Alert variant="danger">
            <p className="mb-0">
              <strong>Are you sure you want to clear the entire download list?</strong>
            </p>
            <p className="mb-0 mt-2">
              This will remove all {downloadList.length} users from the download queue, including:
            </p>
            <ul className="mb-0 mt-2">
              <li>{downloadList.filter(u => u.downloaded).length} already downloaded users</li>
              <li>{downloadList.filter(u => !u.downloaded).length} pending users</li>
            </ul>
            <p className="mb-0 mt-2 text-danger">
              <strong>This action cannot be undone!</strong>
            </p>
          </Alert>
        </Modal.Body>
        <Modal.Footer>
          <Button 
            variant="secondary" 
            onClick={() => setShowClearConfirmModal(false)}
            disabled={clearingDownloadList}
          >
            Cancel
          </Button>
          <Button 
            variant="danger" 
            onClick={handleClearDownloadList}
            disabled={clearingDownloadList}
          >
            {clearingDownloadList ? (
              <>
                <Spinner size="sm" className="me-2" />
                Clearing...
              </>
            ) : (
              <>
                <i className="bi bi-trash me-2"></i>
                Clear Download List
              </>
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default DownloadTab;