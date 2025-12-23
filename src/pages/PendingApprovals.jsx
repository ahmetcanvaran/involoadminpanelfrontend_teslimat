import React, { useState, useEffect } from 'react';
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
  OverlayTrigger,
  Tooltip,
  Pagination,
  InputGroup
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import PendingCategoryCounts from '../components/PendingCategoryCounts';
import RandomUrlsModal from '../components/RandomUrlsModal';
import { temporaryUrlsAPI } from '../services/api';

const PendingApprovals = () => {
  const [pendingItems, setPendingItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [statistics, setStatistics] = useState(null);
  
  // Categories state - now dynamic
  const [categories, setCategories] = useState({});
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  
  // Category counts state
  const [categoryCounts, setCategoryCounts] = useState(null);
  const [categoryCountsLoading, setCategoryCountsLoading] = useState(true);
  const [categoryCountsError, setCategoryCountsError] = useState(false);
  const [labelerInfo, setLabelerInfo] = useState(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  // Filter state
  const [submitters, setSubmitters] = useState([]);
  const [allSubmitters, setAllSubmitters] = useState([]); // Store complete list of submitters
  const [selectedSubmitter, setSelectedSubmitter] = useState('');
  const [selectedItems, setSelectedItems] = useState([]);
  
  // Status filter state - UPDATED to include 'all'
  const [statusFilter, setStatusFilter] = useState('pending');
  
  // Modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showBatchActionModal, setShowBatchActionModal] = useState(false);
  const [showRandomUrlsModal, setShowRandomUrlsModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [rejectingItem, setRejectingItem] = useState(null);
  const [batchAction, setBatchAction] = useState('');
  
  // Form data
  const [editFormData, setEditFormData] = useState({
    category: '',
    subcategory: ''
  });
  const [rejectionReason, setRejectionReason] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [processingBatch, setProcessingBatch] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchStatistics();
    fetchCategoryCounts();
  }, []);

  useEffect(() => {
    fetchItems();
  }, [currentPage, itemsPerPage, selectedSubmitter, statusFilter]);

  useEffect(() => {
    fetchCategoryCounts(selectedSubmitter);
  }, [selectedSubmitter]);

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const response = await temporaryUrlsAPI.getCategories();
      
      if (response.status === 'success') {
        setCategories(response.data.categories || {});
      } else {
        console.error('Failed to fetch categories:', response.message);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchCategoryCounts = async (labelerId = null) => {
    try {
      setCategoryCountsLoading(true);
      setCategoryCountsError(false);
      
      let response;
      if (labelerId) {
        // Fetch labeler-specific counts
        response = await temporaryUrlsAPI.getPendingCategoryCountsByLabeler(labelerId);
        if (response.status === 'success') {
          setCategoryCounts(response.data.category_counts || {});
          setLabelerInfo(response.data.labeler_info || null);
        }
      } else {
        // Fetch all pending counts
        response = await temporaryUrlsAPI.getPendingCategoryCounts();
        if (response.status === 'success') {
          setCategoryCounts(response.data || {});
          setLabelerInfo(null);
        }
      }
    } catch (err) {
      console.error('Error fetching category counts:', err);
      setCategoryCountsError(true);
    } finally {
      setCategoryCountsLoading(false);
    }
  };

  const fetchItems = async () => {
    try {
      setLoading(true);
      setError('');
      
      const params = {
        page: currentPage,
        per_page: itemsPerPage
      };
      
      if (selectedSubmitter) {
        params.submitter_id = selectedSubmitter;
      }
      
      let response;
      
      // Use appropriate API based on status filter
      if (statusFilter === 'pending') {
        response = await temporaryUrlsAPI.getPendingReviewsPaginated(params);
      } else if (statusFilter === 'all') {
        // For 'all' status, we need to make multiple calls and aggregate
        // This is a limitation of the current API - ideally there would be an endpoint for all URLs
        // For now, we'll show a message that this view is not available
        setError('Viewing all submissions regardless of status is not currently supported. Please select a specific status.');
        setLoading(false);
        return;
      } else {
        response = await temporaryUrlsAPI.filterByStatus(statusFilter, params);
      }
      
      if (response.status === 'success') {
        // Handle different response structures
        const items = response.data.pending_urls || response.data.urls || [];
        setPendingItems(items);
        
        // Update submitters list if available
        if (response.data.submitters) {
          setSubmitters(response.data.submitters);
          
          // Only update allSubmitters when fetching without filter (to maintain complete list)
          if (!selectedSubmitter) {
            setAllSubmitters(response.data.submitters);
          }
        }
        
        // Update pagination info
        if (response.meta?.pagination) {
          setTotalItems(response.meta.pagination.total_items);
          setTotalPages(response.meta.pagination.total_pages);
        }
      } else {
        setError(response.message || 'Failed to load items');
      }
    } catch (err) {
      console.error('Error fetching items:', err);
      setError(err.response?.data?.message || 'Failed to load items');
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await temporaryUrlsAPI.getStatistics();
      if (response.status === 'success') {
        setStatistics(response.data.statistics);
      }
    } catch (err) {
      console.error('Error fetching statistics:', err);
    }
  };

  const handleStatusFilterChange = (status) => {
    setStatusFilter(status);
    setCurrentPage(1); // Reset to first page
    setSelectedItems([]); // Clear selection
    if (status !== 'pending') {
      setSelectedSubmitter(''); // Clear submitter filter when changing status
    }
  };

  const handleApprove = async (item, updatedCategory = null, updatedSubcategory = null) => {
    try {
      setProcessingId(item.temp_url_id);
      
      const reviewData = {
        action: 'approve',
        category: updatedCategory || item.category,
        subcategory: updatedSubcategory || item.subcategory,
        review_notes: updatedCategory ? `Category updated from ${item.category}/${item.subcategory} to ${updatedCategory}/${updatedSubcategory}` : ''
      };

      const response = await temporaryUrlsAPI.reviewUrl(item.temp_url_id, reviewData);
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: response.message || 'URL approved and added to dataset!' 
        });
        
        // Remove from pending list
        setPendingItems(prev => prev.filter(p => p.temp_url_id !== item.temp_url_id));
        setSelectedItems(prev => prev.filter(id => id !== item.temp_url_id));
        setTotalItems(prev => prev - 1);
        
        // Refresh statistics and category counts
        fetchStatistics();
        fetchCategoryCounts(selectedSubmitter);
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to approve submission' 
        });
      }
    } catch (err) {
      console.error('Error approving submission:', err);
      setMessage({ 
        type: 'danger', 
        text: err.response?.data?.message || 'Failed to approve submission' 
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectingItem || !rejectionReason.trim()) return;

    try {
      setProcessingId(rejectingItem.temp_url_id);
      
      const reviewData = {
        action: 'reject',
        rejection_reason: rejectionReason.trim()
      };

      const response = await temporaryUrlsAPI.reviewUrl(rejectingItem.temp_url_id, reviewData);
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: 'Submission rejected.' 
        });
        
        // Remove from pending list
        setPendingItems(prev => prev.filter(p => p.temp_url_id !== rejectingItem.temp_url_id));
        setSelectedItems(prev => prev.filter(id => id !== rejectingItem.temp_url_id));
        setTotalItems(prev => prev - 1);
        
        // Close modal and reset
        setShowRejectModal(false);
        setRejectingItem(null);
        setRejectionReason('');
        
        // Refresh statistics and category counts
        fetchStatistics();
        fetchCategoryCounts(selectedSubmitter);
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to reject submission' 
        });
      }
    } catch (err) {
      console.error('Error rejecting submission:', err);
      setMessage({ 
        type: 'danger', 
        text: err.response?.data?.message || 'Failed to reject submission' 
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleBatchAction = async () => {
    if (!selectedItems.length || !batchAction) return;

    try {
      setProcessingBatch(true);
      
      const reviewData = {
        temp_url_ids: selectedItems,
        action: batchAction
      };
      
      if (batchAction === 'reject' && !rejectionReason.trim()) {
        setMessage({ 
          type: 'danger', 
          text: 'Rejection reason is required' 
        });
        return;
      }
      
      if (batchAction === 'reject') {
        reviewData.rejection_reason = rejectionReason.trim();
      }

      const response = await temporaryUrlsAPI.batchReviewUrls(reviewData);
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: response.message || `Successfully ${batchAction}d ${selectedItems.length} submissions` 
        });
        
        // Remove processed items from list
        if (response.data?.results?.success) {
          const successIds = response.data.results.success.map(item => item.temp_url_id);
          setPendingItems(prev => prev.filter(p => !successIds.includes(p.temp_url_id)));
          setTotalItems(prev => prev - successIds.length);
        }
        
        // Clear selection
        setSelectedItems([]);
        
        // Close modal
        setShowBatchActionModal(false);
        setBatchAction('');
        setRejectionReason('');
        
        // Refresh statistics and category counts
        fetchStatistics();
        fetchCategoryCounts(selectedSubmitter);
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to process batch action' 
        });
      }
    } catch (err) {
      console.error('Error processing batch action:', err);
      setMessage({ 
        type: 'danger', 
        text: err.response?.data?.message || 'Failed to process batch action' 
      });
    } finally {
      setProcessingBatch(false);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setEditFormData({
      category: item.category,
      subcategory: item.subcategory
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async () => {
    if (!editingItem) return;

    try {
      await handleApprove(editingItem, editFormData.category, editFormData.subcategory);
      setShowEditModal(false);
      setEditingItem(null);
    } catch (err) {
      console.error('Error updating and approving:', err);
    }
  };

  const handleSelectAll = (checked) => {
    if (checked) {
      setSelectedItems(pendingItems.map(item => item.temp_url_id));
    } else {
      setSelectedItems([]);
    }
  };

  const handleSelectItem = (itemId, checked) => {
    if (checked) {
      setSelectedItems(prev => [...prev, itemId]);
    } else {
      setSelectedItems(prev => prev.filter(id => id !== itemId));
    }
  };

  const subcategories = editFormData.category ? categories[editFormData.category] || [] : [];

  const getStatusBadge = (item) => {
    // Map status to appropriate badge
    const statusBadgeMap = {
      'pending': { bg: 'warning', text: 'Pending Review' },
      'approved': { bg: 'success', text: 'Approved' },
      'rejected': { bg: 'danger', text: 'Rejected' },
      'needs_review': { bg: 'info', text: 'Needs Review' }
    };
    
    const badge = statusBadgeMap[item.status] || { bg: 'secondary', text: item.status };
    
    // Show main status badge
    return (
      <>
        <Badge bg={badge.bg}>{badge.text}</Badge>
        {/* Show additional flag if labeler requested help */}
        {item.needs_admin_categorization && (
          <Badge bg="secondary" className="ms-1" title="Labeler requested categorization help">
            <i className="bi bi-question-circle"></i>
          </Badge>
        )}
      </>
    );
  };

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    setSelectedItems([]); // Clear selection when changing page
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1); // Reset to first page
    setSelectedItems([]); // Clear selection
  };

  const handleSubmitterChange = (e) => {
    setSelectedSubmitter(e.target.value);
    setCurrentPage(1); // Reset to first page
    setSelectedItems([]); // Clear selection
  };

  const selectedSubmitterInfo = submitters.find(s => s.user_id === selectedSubmitter);

  if (loading || categoriesLoading) {
    return (
      <>
        <Navigation />
        <Container className="loading-container">
          <Spinner animation="border" />
        </Container>
      </>
    );
  }

  const pageTitle = () => {
    switch (statusFilter) {
      case 'all':
        return 'All Submissions';
      case 'approved':
        return 'Approved Submissions';
      case 'rejected':
        return 'Rejected Submissions';
      case 'needs_review':
        return 'Submissions Needing Review';
      case 'pending':
      default:
        return 'Pending Approvals';
    }
  };

  return (
    <>
      <Navigation />
      <Container>
        <h1 className="mb-4">{pageTitle()}</h1>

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

        {/* Statistics Cards - Now Clickable */}
        {statistics && (
          <Row className="mb-4 justify-content-center">
            <Col xs={12} sm={6} md={4} lg={2} className="mb-3 mb-lg-0">
              <Card 
                className="stat-card h-100"
                style={{ cursor: 'pointer' }}
                onClick={() => handleStatusFilterChange('all')}
              >
                <Card.Body className="text-center">
                  <h5 className="text-muted">Total Submissions</h5>
                  <h2 className="mb-0">{statistics.overall?.total || 0}</h2>
                  {statusFilter === 'all' && (
                    <small className="text-muted">Currently viewing</small>
                  )}
                </Card.Body>
              </Card>
            </Col>
            <Col xs={12} sm={6} md={4} lg={2} className="mb-3 mb-lg-0">
              <Card 
                className={`stat-card h-100 ${statusFilter === 'pending' ? 'border-warning border-2' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleStatusFilterChange('pending')}
              >
                <Card.Body className="text-center">
                  <h5 className="text-muted">Pending Review</h5>
                  <h2 className="mb-0 text-warning">
                    {statistics.overall?.by_status?.pending || 0}
                  </h2>
                  {statusFilter === 'pending' && (
                    <small className="text-muted">Currently viewing</small>
                  )}
                </Card.Body>
              </Card>
            </Col>
            <Col xs={12} sm={6} md={4} lg={2} className="mb-3 mb-lg-0">
              <Card 
                className={`stat-card h-100 ${statusFilter === 'needs_review' ? 'border-info border-2' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleStatusFilterChange('needs_review')}
              >
                <Card.Body className="text-center">
                  <h5 className="text-muted">Needs Review</h5>
                  <h2 className="mb-0 text-info">
                    {statistics.overall?.by_status?.needs_review || 0}
                  </h2>
                  {statusFilter === 'needs_review' && (
                    <small className="text-muted">Currently viewing</small>
                  )}
                </Card.Body>
              </Card>
            </Col>
            <Col xs={12} sm={6} md={4} lg={2} className="mb-3 mb-lg-0">
              <Card 
                className={`stat-card h-100 ${statusFilter === 'approved' ? 'border-success border-2' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleStatusFilterChange('approved')}
              >
                <Card.Body className="text-center">
                  <h5 className="text-muted">Approved</h5>
                  <h2 className="mb-0 text-success">
                    {statistics.overall?.by_status?.approved || 0}
                  </h2>
                  {statusFilter === 'approved' && (
                    <small className="text-muted">Currently viewing</small>
                  )}
                </Card.Body>
              </Card>
            </Col>
            <Col xs={12} sm={6} md={4} lg={2} className="mb-3 mb-lg-0">
              <Card 
                className={`stat-card h-100 ${statusFilter === 'rejected' ? 'border-danger border-2' : ''}`}
                style={{ cursor: 'pointer' }}
                onClick={() => handleStatusFilterChange('rejected')}
              >
                <Card.Body className="text-center">
                  <h5 className="text-muted">Rejected</h5>
                  <h2 className="mb-0 text-danger">
                    {statistics.overall?.by_status?.rejected || 0}
                  </h2>
                  {statusFilter === 'rejected' && (
                    <small className="text-muted">Currently viewing</small>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>
        )}



        {/* Category Counts Section - Show for pending and needs_review statuses */}
        {(statusFilter === 'pending' || statusFilter === 'needs_review') && (
          <PendingCategoryCounts 
            categoryCounts={categoryCounts}
            labelerInfo={labelerInfo}
            loading={categoryCountsLoading}
            error={categoryCountsError}
          />
        )}

        {/* Filters and Controls */}
        <Card className="mb-3">
          <Card.Body>
            <Row className="align-items-end">
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Filter by Status</Form.Label>
                  <Form.Select value={statusFilter} onChange={(e) => handleStatusFilterChange(e.target.value)}>
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="needs_review">Needs Review</option>
                    {/* <option value="all">All Submissions</option> */}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={3}>
                <Form.Group>
                  <Form.Label>Filter by Labeler</Form.Label>
                  <Form.Select value={selectedSubmitter} onChange={handleSubmitterChange}>
                    <option value="">All Labelers</option>
                    {allSubmitters.map(submitter => (
                      <option key={submitter.user_id} value={submitter.user_id}>
                        {submitter.full_name || submitter.username} ({submitter.submission_count})
                      </option>
                    ))}
                  </Form.Select>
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
                {selectedItems.length > 0 && (statusFilter === 'pending' || statusFilter === 'needs_review') && (
                  <div className="d-inline-block">
                    <span className="me-3">{selectedItems.length} selected</span>
                    <Button 
                      variant="success" 
                      className="me-2"
                      onClick={() => {
                        setBatchAction('approve');
                        setShowBatchActionModal(true);
                      }}
                    >
                      <i className="bi bi-check-all me-1"></i>
                      Approve Selected
                    </Button>
                    <Button 
                      variant="danger"
                      onClick={() => {
                        setBatchAction('reject');
                        setShowBatchActionModal(true);
                      }}
                    >
                      <i className="bi bi-x-lg me-1"></i>
                      Reject Selected
                    </Button>
                  </div>
                )}
              </Col>
            </Row>
            {selectedSubmitterInfo && (
              <Row className="mt-2">
                <Col className="d-flex justify-content-between align-items-center">
                  <small className="text-muted">
                    Showing submissions from: <strong>{selectedSubmitterInfo.full_name || selectedSubmitterInfo.username}</strong> 
                    ({selectedSubmitterInfo.submission_count} total {statusFilter})
                  </small>
                  <Button 
                    variant="outline-primary" 
                    size="sm"
                    onClick={() => setShowRandomUrlsModal(true)}
                  >
                    <i className="bi bi-shuffle me-1"></i>
                    Show Random URLs
                  </Button>
                </Col>
              </Row>
            )}
          </Card.Body>
        </Card>

        <Card>
          <Card.Header>
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">
                {statusFilter === 'pending' && 'Submissions Awaiting Review'}
                {statusFilter === 'approved' && 'Approved Submissions'}
                {statusFilter === 'rejected' && 'Rejected Submissions'}
                {statusFilter === 'needs_review' && 'Submissions Needing Review'}
                {statusFilter === 'all' && 'All Submissions'}
              </h5>
              <div>
                <Badge bg={statusFilter === 'pending' ? 'warning' : statusFilter === 'approved' ? 'success' : statusFilter === 'rejected' ? 'danger' : statusFilter === 'needs_review' ? 'info' : 'secondary'} className="me-2">
                  {totalItems} total
                </Badge>
                <Badge bg="secondary">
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
                    {(statusFilter === 'pending' || statusFilter === 'needs_review') && (
                      <th width="40">
                        <Form.Check
                          type="checkbox"
                          checked={selectedItems.length === pendingItems.length && pendingItems.length > 0}
                          onChange={(e) => handleSelectAll(e.target.checked)}
                        />
                      </th>
                    )}
                    <th>Instagram URL</th>
                    <th>Category</th>
                    <th>Subcategory</th>
                    <th>Submitted By</th>
                    <th>Submitted At</th>
                    {(statusFilter === 'approved' || statusFilter === 'rejected') && <th>Reviewed At</th>}
                    {statusFilter === 'rejected' && <th>Rejection Reason</th>}
                    <th>Status</th>
                    {(statusFilter === 'pending' || statusFilter === 'needs_review') && <th width="150">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {pendingItems.map((item) => (
                    <tr key={item.temp_url_id}>
                      {(statusFilter === 'pending' || statusFilter === 'needs_review') && (
                        <td>
                          <Form.Check
                            type="checkbox"
                            checked={selectedItems.includes(item.temp_url_id)}
                            onChange={(e) => handleSelectItem(item.temp_url_id, e.target.checked)}
                          />
                        </td>
                      )}
                      <td>
                        <a href={item.ig_url} target="_blank" rel="noopener noreferrer">
                          {item.ig_url}
                        </a>
                      </td>
                      <td>
                        <Badge bg="info" className="badge-category">
                          {item.category}
                        </Badge>
                      </td>
                      <td>{item.subcategory}</td>
                      <td>
                        {item.submitter_info ? (
                          <OverlayTrigger
                            placement="top"
                            overlay={
                              <Tooltip>
                                {item.submitter_info.full_name || item.submitter_info.username}
                              </Tooltip>
                            }
                          >
                            <span style={{ cursor: 'help' }}>
                              {item.submitter_info.username}
                            </span>
                          </OverlayTrigger>
                        ) : (
                          <span className="text-muted">Unknown</span>
                        )}
                      </td>
                      <td>
                        <small>{new Date(item.created_at).toLocaleString()}</small>
                      </td>
                      {(statusFilter === 'approved' || statusFilter === 'rejected') && (
                        <td>
                          <small>
                            {item.reviewed_at 
                              ? new Date(item.reviewed_at).toLocaleString()
                              : '-'}
                          </small>
                        </td>
                      )}
                      {statusFilter === 'rejected' && (
                        <td>
                          <small className="text-danger">
                            {item.rejection_reason || '-'}
                          </small>
                        </td>
                      )}
                      <td>{getStatusBadge(item)}</td>
                      {(statusFilter === 'pending' || statusFilter === 'needs_review') && (
                        <td>
                          <div className="action-buttons">
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => handleApprove(item)}
                              disabled={processingId === item.temp_url_id}
                              title="Approve"
                            >
                              {processingId === item.temp_url_id ? (
                                <Spinner size="sm" />
                              ) : (
                                <i className="bi bi-check-lg"></i>
                              )}
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleEdit(item)}
                              disabled={processingId === item.temp_url_id}
                              title="Edit & Approve"
                            >
                              <i className="bi bi-pencil"></i>
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                setRejectingItem(item);
                                setShowRejectModal(true);
                              }}
                              disabled={processingId === item.temp_url_id}
                              title="Reject"
                            >
                              <i className="bi bi-x-lg"></i>
                            </Button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </Table>
              
              {pendingItems.length === 0 && (
                <div className="text-center py-3">
                  <p className="text-muted mb-0">
                    {statusFilter === 'pending' && 'No pending submissions'}
                    {statusFilter === 'approved' && 'No approved submissions'}
                    {statusFilter === 'rejected' && 'No rejected submissions'}
                    {statusFilter === 'needs_review' && 'No submissions needing review'}
                    {statusFilter === 'all' && 'No submissions found'}
                  </p>
                </div>
              )}
            </div>
          </Card.Body>
          {totalPages > 1 && (
            <Card.Footer>
              <div className="d-flex justify-content-center">
                <Pagination>
                  <Pagination.First 
                    onClick={() => handlePageChange(1)} 
                    disabled={currentPage === 1}
                  />
                  <Pagination.Prev 
                    onClick={() => handlePageChange(currentPage - 1)} 
                    disabled={currentPage === 1}
                  />
                  
                  {/* Show page numbers */}
                  {[...Array(Math.min(5, totalPages))].map((_, idx) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = idx + 1;
                    } else if (currentPage <= 3) {
                      pageNum = idx + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + idx;
                    } else {
                      pageNum = currentPage - 2 + idx;
                    }
                    
                    if (pageNum > 0 && pageNum <= totalPages) {
                      return (
                        <Pagination.Item
                          key={pageNum}
                          active={pageNum === currentPage}
                          onClick={() => handlePageChange(pageNum)}
                        >
                          {pageNum}
                        </Pagination.Item>
                      );
                    }
                    return null;
                  })}
                  
                  <Pagination.Next 
                    onClick={() => handlePageChange(currentPage + 1)} 
                    disabled={currentPage === totalPages}
                  />
                  <Pagination.Last 
                    onClick={() => handlePageChange(totalPages)} 
                    disabled={currentPage === totalPages}
                  />
                </Pagination>
              </div>
            </Card.Footer>
          )}
        </Card>

        {/* Edit Modal */}
        <Modal show={showEditModal} onHide={() => setShowEditModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Edit Submission Category</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="mb-3">
              <strong>URL:</strong> {editingItem?.ig_url}
            </p>
            <p className="mb-3">
              <strong>Current Status:</strong> {editingItem && getStatusBadge(editingItem)}
            </p>
            {editingItem?.needs_admin_categorization && (
              <Alert variant="info">
                <i className="bi bi-info-circle me-2"></i>
                <strong>Note:</strong> The labeler requested help with categorization
              </Alert>
            )}
            <Form>
              <Form.Group className="mb-3">
                <Form.Label>Category</Form.Label>
                <Form.Select
                  value={editFormData.category}
                  onChange={(e) => setEditFormData({
                    ...editFormData,
                    category: e.target.value,
                    subcategory: ''
                  })}
                >
                  <option value="">Select a category</option>
                  {Object.keys(categories).map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
              <Form.Group>
                <Form.Label>Subcategory</Form.Label>
                <Form.Select
                  value={editFormData.subcategory}
                  onChange={(e) => setEditFormData({
                    ...editFormData,
                    subcategory: e.target.value
                  })}
                  disabled={!editFormData.category}
                >
                  <option value="">Select a subcategory</option>
                  {subcategories.map(subcategory => (
                    <option key={subcategory} value={subcategory}>
                      {subcategory}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button 
              variant="success" 
              onClick={handleEditSubmit}
              disabled={!editFormData.category || !editFormData.subcategory}
            >
              Save & Approve
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Reject Modal */}
        <Modal show={showRejectModal} onHide={() => setShowRejectModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Reject Submission</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Alert variant="warning">
              <i className="bi bi-exclamation-triangle me-2"></i>
              You are about to reject this submission. Please provide a reason.
            </Alert>
            <p className="mb-3">
              <strong>URL:</strong> {rejectingItem?.ig_url}
            </p>
            <Form>
              <Form.Group>
                <Form.Label>Rejection Reason <span className="text-danger">*</span></Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Please provide a clear reason for rejection..."
                  required
                />
                <Form.Text className="text-muted">
                  This reason will be visible to the labeler
                </Form.Text>
              </Form.Group>
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button 
              variant="secondary" 
              onClick={() => {
                setShowRejectModal(false);
                setRejectingItem(null);
                setRejectionReason('');
              }}
            >
              Cancel
            </Button>
            <Button 
              variant="danger" 
              onClick={handleReject}
              disabled={!rejectionReason.trim() || processingId === rejectingItem?.temp_url_id}
            >
              {processingId === rejectingItem?.temp_url_id ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Rejecting...
                </>
              ) : (
                'Reject Submission'
              )}
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Batch Action Modal */}
        <Modal show={showBatchActionModal} onHide={() => setShowBatchActionModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>
              {batchAction === 'approve' ? 'Approve' : 'Reject'} Multiple Submissions
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Alert variant={batchAction === 'approve' ? 'info' : 'warning'}>
              <i className={`bi bi-${batchAction === 'approve' ? 'info-circle' : 'exclamation-triangle'} me-2`}></i>
              You are about to {batchAction} {selectedItems.length} submission{selectedItems.length > 1 ? 's' : ''}.
            </Alert>
            
            {batchAction === 'reject' && (
              <Form>
                <Form.Group>
                  <Form.Label>Rejection Reason <span className="text-danger">*</span></Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Please provide a clear reason for rejection..."
                    required
                  />
                  <Form.Text className="text-muted">
                    This reason will be visible to all affected labelers
                  </Form.Text>
                </Form.Group>
              </Form>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button 
              variant="secondary" 
              onClick={() => {
                setShowBatchActionModal(false);
                setBatchAction('');
                setRejectionReason('');
              }}
              disabled={processingBatch}
            >
              Cancel
            </Button>
            <Button 
              variant={batchAction === 'approve' ? 'success' : 'danger'}
              onClick={handleBatchAction}
              disabled={processingBatch || (batchAction === 'reject' && !rejectionReason.trim())}
            >
              {processingBatch ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Processing...
                </>
              ) : (
                `${batchAction === 'approve' ? 'Approve' : 'Reject'} ${selectedItems.length} Submission${selectedItems.length > 1 ? 's' : ''}`
              )}
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Random URLs Modal */}
        <RandomUrlsModal
          show={showRandomUrlsModal}
          onHide={() => setShowRandomUrlsModal(false)}
          labelerId={selectedSubmitter}
          labelerInfo={selectedSubmitterInfo}
        />
      </Container>
    </>
  );
};

export default PendingApprovals;