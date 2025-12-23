import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Card, 
  Form, 
  Button, 
  Alert, 
  Row, 
  Col, 
  Table, 
  Badge, 
  Tabs, 
  Tab,
  ListGroup,
  Spinner,
  ProgressBar,
  Modal
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import PendingCategoryCounts from '../components/PendingCategoryCounts';
import { temporaryUrlsAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const SubmitURL = () => {
  const { user } = useAuth();
  
  // Categories state - now dynamic
  const [categories, setCategories] = useState({});
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  
  // Form data states
  const [formData, setFormData] = useState({
    category: '',
    subcategory: '',
    uncertain: false,
    urlsText: ''
  });
  
  // URL checking states
  const [checkResults, setCheckResults] = useState(null);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Removed URLs tracking for same category tab
  const [removedUrls, setRemovedUrls] = useState(new Set());
  
  // Messages and UI states
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('submit');
  
  // Different categories form data
  const [differentCategoriesForm, setDifferentCategoriesForm] = useState({
    urlsText: '',
    urlCategories: {} // { url: { category, subcategory, uncertain } }
  });
  const [differentCategoriesResults, setDifferentCategoriesResults] = useState(null);
  
  // Removed URLs tracking for different categories tab
  const [removedUrlsDifferent, setRemovedUrlsDifferent] = useState(new Set());
  
  // My submissions states
  const [mySubmissions, setMySubmissions] = useState([]);
  const [myStats, setMyStats] = useState(null);
  const [loadingSubmissions, setLoadingSubmissions] = useState(false);
  
  // Category counts states for My Submissions tab
  const [myCategoryCounts, setMyCategoryCounts] = useState(null);
  const [myLabelerInfo, setMyLabelerInfo] = useState(null);
  const [categoryCountsLoading, setCategoryCountsLoading] = useState(false);
  const [categoryCountsError, setCategoryCountsError] = useState(false);
  
  // Edit modal states
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [editFormData, setEditFormData] = useState({
    category: '',
    subcategory: '',
    needs_admin_categorization: false
  });
  const [processingEdit, setProcessingEdit] = useState(false);

  // Fetch categories on component mount
  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (activeTab === 'submissions') {
      fetchMySubmissions();
      fetchMyStats();
      fetchMyCategoryCounts();
    }
  }, [activeTab]);

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const response = await temporaryUrlsAPI.getCategories();
      
      if (response.status === 'success') {
        setCategories(response.data.categories || {});
      } else {
        console.error('Failed to fetch categories:', response.message);
        setMessage({ 
          type: 'warning', 
          text: 'Failed to load categories. Please refresh the page.' 
        });
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
      setMessage({ 
        type: 'danger', 
        text: 'Failed to load categories. Please refresh the page.' 
      });
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchMySubmissions = async () => {
    try {
      setLoadingSubmissions(true);
      const response = await temporaryUrlsAPI.getMySubmissions();
      if (response.status === 'success') {
        setMySubmissions(response.data.submissions || []);
      }
    } catch (err) {
      console.error('Error fetching submissions:', err);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const fetchMyStats = async () => {
    try {
      const response = await temporaryUrlsAPI.getMyStats();
      if (response.status === 'success') {
        setMyStats(response.data.statistics);
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const fetchMyCategoryCounts = async () => {
    if (!user?.user_id) return;
    
    try {
      setCategoryCountsLoading(true);
      setCategoryCountsError(false);
      
      const response = await temporaryUrlsAPI.getPendingCategoryCountsByLabeler(user.user_id);
      if (response.status === 'success') {
        setMyCategoryCounts(response.data.category_counts || {});
        setMyLabelerInfo(response.data.labeler_info || null);
      }
    } catch (err) {
      console.error('Error fetching category counts:', err);
      setCategoryCountsError(true);
    } finally {
      setCategoryCountsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === 'checkbox' ? checked : value;
    
    setFormData(prev => ({
      ...prev,
      [name]: newValue,
      ...(name === 'category' && { subcategory: '' })
    }));
  };

  const handleCheckUrls = async () => {
    setMessage({ type: '', text: '' });
    setCheckResults(null);
    setRemovedUrls(new Set()); // Reset removed URLs

    if (!formData.urlsText.trim()) {
      setMessage({ 
        type: 'danger', 
        text: 'Please enter at least one URL to check' 
      });
      return;
    }

    if (!formData.category || !formData.subcategory) {
      setMessage({ 
        type: 'danger', 
        text: 'Please select category and subcategory before checking URLs' 
      });
      return;
    }

    setChecking(true);

    try {
      const response = await temporaryUrlsAPI.checkUrls(formData.urlsText);

      if (response.status === 'success') {
        setCheckResults(response.data);
        
        // Show appropriate message
        const available = response.data.summary.available_to_add;
        if (available > 0) {
          setMessage({ 
            type: 'success', 
            text: `${available} URL(s) are available to add. Review the results below.` 
          });
        } else {
          setMessage({ 
            type: 'warning', 
            text: 'No new URLs available to add. Check the results below for details.' 
          });
        }
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to check URLs' 
        });
      }
    } catch (err) {
      console.error('Error checking URLs:', err);
      setMessage({ 
        type: 'danger', 
        text: err.response?.data?.message || 'Failed to check URLs. Please try again.' 
      });
    } finally {
      setChecking(false);
    }
  };

  const handleRemoveUrl = (url) => {
    setRemovedUrls(prev => new Set(prev).add(url));
  };

  const handleRemoveUrlDifferent = (url) => {
    setRemovedUrlsDifferent(prev => new Set(prev).add(url));
    // Also remove from urlCategories
    setDifferentCategoriesForm(prev => {
      const newUrlCategories = { ...prev.urlCategories };
      delete newUrlCategories[url];
      return { ...prev, urlCategories: newUrlCategories };
    });
  };

  const getFilteredAvailableUrls = () => {
    if (!checkResults) return [];
    return checkResults.details.available_to_add.filter(url => !removedUrls.has(url));
  };

  const getFilteredAvailableUrlsDifferent = () => {
    if (!differentCategoriesResults) return [];
    return differentCategoriesResults.details.available_to_add.filter(url => !removedUrlsDifferent.has(url));
  };

  const handleSubmitMultiple = async () => {
    const filteredUrls = getFilteredAvailableUrls();
    
    if (!checkResults || filteredUrls.length === 0) {
      setMessage({ 
        type: 'warning', 
        text: 'No URLs available to submit. Please check URLs first.' 
      });
      return;
    }

    setSubmitting(true);
    setMessage({ type: '', text: '' });

    try {
      const submissionData = {
        urls: filteredUrls,
        category: formData.category,
        subcategory: formData.subcategory,
        needs_admin_categorization: formData.uncertain
      };

      const response = await temporaryUrlsAPI.submitMultipleUrls(submissionData);

      if (response.status === 'success' || response.status_code === 201) {
        const successCount = response.data.successfully_added.count;
        setMessage({ 
          type: 'success', 
          text: response.message || `Successfully submitted ${successCount} URL(s) for review!` 
        });

        // Reset form and results
        setFormData({
          ...formData,
          urlsText: '',
          uncertain: false
        });
        setCheckResults(null);
        setRemovedUrls(new Set());

        // Refresh submissions if on that tab
        if (activeTab === 'submissions') {
          fetchMySubmissions();
          fetchMyStats();
          fetchMyCategoryCounts();
        }
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Some URLs failed to submit. Check the details above.' 
        });
      }
    } catch (err) {
      console.error('Submission error:', err);
      setMessage({ 
        type: 'danger', 
        text: err.response?.data?.message || 'Failed to submit URLs. Please try again.' 
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Handle checking URLs for different categories
  const handleCheckUrlsDifferentCategories = async () => {
    setMessage({ type: '', text: '' });
    setDifferentCategoriesResults(null);
    setRemovedUrlsDifferent(new Set()); // Reset removed URLs

    if (!differentCategoriesForm.urlsText.trim()) {
      setMessage({ 
        type: 'danger', 
        text: 'Please enter at least one URL to check' 
      });
      return;
    }

    setChecking(true);

    try {
      const response = await temporaryUrlsAPI.checkUrls(differentCategoriesForm.urlsText);

      if (response.status === 'success') {
        setDifferentCategoriesResults(response.data);
        
        // Initialize category data for available URLs
        const urlCategories = {};
        response.data.details.available_to_add.forEach(url => {
          urlCategories[url] = {
            category: '',
            subcategory: '',
            uncertain: false
          };
        });
        setDifferentCategoriesForm(prev => ({
          ...prev,
          urlCategories
        }));
        
        // Show appropriate message
        const available = response.data.summary.available_to_add;
        if (available > 0) {
          setMessage({ 
            type: 'success', 
            text: `${available} URL(s) are available to add. Assign categories below.` 
          });
        } else {
          setMessage({ 
            type: 'warning', 
            text: 'No new URLs available to add. Check the results below for details.' 
          });
        }
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to check URLs' 
        });
      }
    } catch (err) {
      console.error('Error checking URLs:', err);
      setMessage({ 
        type: 'danger', 
        text: err.response?.data?.message || 'Failed to check URLs. Please try again.' 
      });
    } finally {
      setChecking(false);
    }
  };

  // Handle submitting with different categories
  const handleSubmitDifferentCategories = async () => {
    const filteredUrls = getFilteredAvailableUrlsDifferent();
    
    if (!differentCategoriesResults || filteredUrls.length === 0) {
      setMessage({ 
        type: 'warning', 
        text: 'No URLs available to submit.' 
      });
      return;
    }

    // Validate all URLs have categories
    const invalidUrls = [];
    filteredUrls.forEach(url => {
      const data = differentCategoriesForm.urlCategories[url];
      if (!data || !data.category || !data.subcategory) {
        invalidUrls.push(url);
      }
    });

    if (invalidUrls.length > 0) {
      setMessage({ 
        type: 'danger', 
        text: `Please select category and subcategory for all URLs. ${invalidUrls.length} URL(s) missing categories.` 
      });
      return;
    }

    setSubmitting(true);
    setMessage({ type: '', text: '' });

    try {
      // Prepare submission data
      const urls = filteredUrls.map(url => ({
        ig_url: url,
        category: differentCategoriesForm.urlCategories[url].category,
        subcategory: differentCategoriesForm.urlCategories[url].subcategory,
        needs_admin_categorization: differentCategoriesForm.urlCategories[url].uncertain
      }));

      const response = await temporaryUrlsAPI.submitInBulk({ urls });

      if (response.status === 'success' || response.status_code === 201 || response.status_code === 207) {
        const successCount = response.data.successfully_added.count;
        setMessage({ 
          type: 'success', 
          text: response.message || `Successfully submitted ${successCount} URL(s) for review!` 
        });

        // Reset form and results
        setDifferentCategoriesForm({
          urlsText: '',
          urlCategories: {}
        });
        setDifferentCategoriesResults(null);
        setRemovedUrlsDifferent(new Set());

        // Refresh submissions if on that tab
        if (activeTab === 'submissions') {
          fetchMySubmissions();
          fetchMyStats();
          fetchMyCategoryCounts();
        }
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Some URLs failed to submit. Check the details above.' 
        });
      }
    } catch (err) {
      console.error('Submission error:', err);
      setMessage({ 
        type: 'danger', 
        text: err.response?.data?.message || 'Failed to submit URLs. Please try again.' 
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Update category for a specific URL
  const updateUrlCategory = (url, field, value) => {
    setDifferentCategoriesForm(prev => ({
      ...prev,
      urlCategories: {
        ...prev.urlCategories,
        [url]: {
          ...prev.urlCategories[url],
          [field]: value,
          ...(field === 'category' && { subcategory: '' }) // Reset subcategory when category changes
        }
      }
    }));
  };

  const getStatusBadge = (status) => {
    const badges = {
      'pending': { bg: 'warning', text: 'Pending' },
      'approved': { bg: 'success', text: 'Approved' },
      'rejected': { bg: 'danger', text: 'Rejected' },
      'needs_review': { bg: 'info', text: 'Needs Review' }
    };
    const badge = badges[status] || { bg: 'secondary', text: status };
    return <Badge bg={badge.bg}>{badge.text}</Badge>;
  };

  // Handle edit button click
  const handleEdit = (submission) => {
    setEditingItem(submission);
    setEditFormData({
      category: submission.category,
      subcategory: submission.subcategory,
      needs_admin_categorization: submission.needs_admin_categorization || false
    });
    setShowEditModal(true);
  };

  // Handle edit form submission
  const handleEditSubmit = async () => {
    if (!editingItem) return;

    try {
      setProcessingEdit(true);
      
      const response = await temporaryUrlsAPI.editUrlCategory(
        editingItem.temp_url_id, 
        editFormData
      );
      
      if (response.status === 'success') {
        setMessage({ 
          type: 'success', 
          text: response.message || 'Category updated successfully!' 
        });
        
        // Update the submission in the list
        setMySubmissions(prev => 
          prev.map(sub => 
            sub.temp_url_id === editingItem.temp_url_id 
              ? { ...sub, ...editFormData }
              : sub
          )
        );
        
        // Close modal
        setShowEditModal(false);
        setEditingItem(null);
        
        // Refresh data
        fetchMySubmissions();
        fetchMyCategoryCounts();
      } else {
        setMessage({ 
          type: 'danger', 
          text: response.message || 'Failed to update category' 
        });
      }
    } catch (err) {
      console.error('Error updating category:', err);
      setMessage({ 
        type: 'danger', 
        text: err.response?.data?.message || 'Failed to update category. Please try again.' 
      });
    } finally {
      setProcessingEdit(false);
    }
  };

  const subcategories = formData.category ? categories[formData.category] || [] : [];
  const editSubcategories = editFormData.category ? categories[editFormData.category] || [] : [];

  // Show loading spinner while categories are being fetched
  if (categoriesLoading) {
    return (
      <>
        <Navigation />
        <Container className="d-flex justify-content-center align-items-center" style={{ minHeight: '60vh' }}>
          <div className="text-center">
            <Spinner animation="border" />
            <p className="mt-2">Loading categories...</p>
          </div>
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <Container>
        <h1 className="mb-4">Submit Instagram URLs</h1>

        <Tabs
          activeKey={activeTab}
          onSelect={(k) => setActiveTab(k)}
          className="mb-4"
        >
          <Tab eventKey="submit" title="Submit with Same Category">
            <Row>
              <Col lg={8}>
                <Card className="url-submission-card">
                  <Card.Header>
                    <h5 className="mb-0">Add Multiple Instagram Users with Same Category</h5>
                  </Card.Header>
                  <Card.Body>
                    {message.text && activeTab === 'submit' && (
                      <Alert 
                        variant={message.type} 
                        dismissible 
                        onClose={() => setMessage({ type: '', text: '' })}
                      >
                        {message.text}
                      </Alert>
                    )}

                    <Form>
                      {/* Category Selection */}
                      <Row>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label>Category <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                              name="category"
                              value={formData.category}
                              onChange={handleChange}
                              required
                              disabled={checking || submitting}
                            >
                              <option value="">Select a category</option>
                              {Object.keys(categories).map(category => (
                                <option key={category} value={category}>
                                  {category}
                                </option>
                              ))}
                            </Form.Select>
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group className="mb-3">
                            <Form.Label>Subcategory <span className="text-danger">*</span></Form.Label>
                            <Form.Select
                              name="subcategory"
                              value={formData.subcategory}
                              onChange={handleChange}
                              required
                              disabled={!formData.category || checking || submitting}
                            >
                              <option value="">Select a subcategory</option>
                              {subcategories.map(subcategory => (
                                <option key={subcategory} value={subcategory}>
                                  {subcategory}
                                </option>
                              ))}
                            </Form.Select>
                          </Form.Group>
                        </Col>
                      </Row>

                      {/* URL Text Area */}
                      <Form.Group className="mb-3">
                        <Form.Label>Instagram URLs <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={8}
                          name="urlsText"
                          placeholder="Enter Instagram URLs, one per line&#10;https://instagram.com/username1&#10;https://instagram.com/username2&#10;..."
                          value={formData.urlsText}
                          onChange={handleChange}
                          disabled={checking || submitting}
                        />
                        <Form.Text className="text-muted">
                          Enter one Instagram profile URL per line. You can paste multiple URLs at once.
                        </Form.Text>
                      </Form.Group>

                      <Form.Group className="mb-3">
                        <Form.Check
                          type="checkbox"
                          id="uncertain-check"
                          name="uncertain"
                          label="I need admin help with categorization"
                          checked={formData.uncertain}
                          onChange={handleChange}
                          disabled={checking || submitting}
                        />
                        <Form.Text className="text-muted">
                          Check this if you're unsure about the correct category for these profiles
                        </Form.Text>
                      </Form.Group>

                      <div className="d-flex gap-2">
                        <Button
                          variant="primary"
                          onClick={handleCheckUrls}
                          disabled={checking || submitting || !formData.urlsText.trim()}
                        >
                          {checking ? (
                            <>
                              <Spinner size="sm" className="me-2" />
                              Checking URLs...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-search me-2"></i>
                              Check URLs
                            </>
                          )}
                        </Button>

                        <Button
                          variant="outline-secondary"
                          onClick={() => {
                            setFormData({
                              ...formData,
                              urlsText: '',
                              uncertain: false
                            });
                            setCheckResults(null);
                            setRemovedUrls(new Set());
                            setMessage({ type: '', text: '' });
                          }}
                          disabled={checking || submitting}
                        >
                          Clear
                        </Button>
                      </div>
                    </Form>

                    {/* Check Results Display */}
                    {checkResults && (
                      <Card className="mt-4">
                        <Card.Header>
                          <h6 className="mb-0">URL Check Results</h6>
                        </Card.Header>
                        <Card.Body>
                          {/* Summary */}
                          <Row className="mb-3">
                            <Col md={2} className="text-center">
                              <h5>{checkResults.summary.correctly_formatted}</h5>
                              <small className="text-muted">Valid Format</small>
                            </Col>
                            <Col md={2} className="text-center">
                              <h5 className="text-danger">{checkResults.summary.incorrectly_formatted}</h5>
                              <small className="text-muted">Invalid Format</small>
                            </Col>
                            <Col md={2} className="text-center">
                              <h5 className="text-warning">{checkResults.summary.exists_in_dataset}</h5>
                              <small className="text-muted">Already in Dataset</small>
                            </Col>
                            <Col md={3} className="text-center">
                              <h5 className="text-info">{checkResults.summary.exists_in_temp_urls}</h5>
                              <small className="text-muted">Pending Review</small>
                            </Col>
                            <Col md={3} className="text-center">
                              <h5 className="text-success">{getFilteredAvailableUrls().length}</h5>
                              <small className="text-muted">Available to Add</small>
                            </Col>
                          </Row>

                          {/* Detailed Results */}
                          {checkResults.details.available_to_add.length > 0 && (
                            <div className="mb-3">
                              <h6 className="text-success">
                                <i className="bi bi-check-circle me-2"></i>
                                Available to Add ({getFilteredAvailableUrls().length} of {checkResults.details.available_to_add.length})
                              </h6>
                              <ListGroup>
                                {checkResults.details.available_to_add.map((url, idx) => (
                                  <ListGroup.Item 
                                    key={idx} 
                                    className={`py-2 ${removedUrls.has(url) ? 'text-decoration-line-through opacity-50' : ''}`}
                                  >
                                    <div className="d-flex justify-content-between align-items-center">
                                      <div>
                                        <i className="bi bi-check text-success me-2"></i>
                                        <a 
                                          href={url} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className={`text-decoration-none ${removedUrls.has(url) ? 'text-muted' : ''}`}
                                        >
                                          {url}
                                          <i className="bi bi-box-arrow-up-right ms-2 small"></i>
                                        </a>
                                      </div>
                                      {!removedUrls.has(url) && (
                                        <Button
                                          variant="outline-danger"
                                          size="sm"
                                          onClick={() => handleRemoveUrl(url)}
                                          title="Remove this URL"
                                        >
                                          <i className="bi bi-x-lg"></i>
                                        </Button>
                                      )}
                                    </div>
                                  </ListGroup.Item>
                                ))}
                              </ListGroup>
                            </div>
                          )}

                          {checkResults.details.exists_in_dataset.length > 0 && (
                            <div className="mb-3">
                              <h6 className="text-warning">
                                <i className="bi bi-exclamation-triangle me-2"></i>
                                Already in Dataset ({checkResults.details.exists_in_dataset.length})
                              </h6>
                              <ListGroup>
                                {checkResults.details.exists_in_dataset.map((url, idx) => (
                                  <ListGroup.Item key={idx} className="py-2">
                                    <i className="bi bi-database text-warning me-2"></i>
                                    <a 
                                      href={url} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-decoration-none"
                                    >
                                      {url}
                                      <i className="bi bi-box-arrow-up-right ms-2 small"></i>
                                    </a>
                                  </ListGroup.Item>
                                ))}
                              </ListGroup>
                            </div>
                          )}

                          {checkResults.details.exists_in_temp_urls.length > 0 && (
                            <div className="mb-3">
                              <h6 className="text-info">
                                <i className="bi bi-clock-history me-2"></i>
                                Pending Review ({checkResults.details.exists_in_temp_urls.length})
                              </h6>
                              <ListGroup>
                                {checkResults.details.exists_in_temp_urls.map((item, idx) => (
                                  <ListGroup.Item key={idx} className="py-2">
                                    <div className="d-flex justify-content-between align-items-center">
                                      <span>
                                        <i className="bi bi-clock text-info me-2"></i>
                                        <a 
                                          href={item.url} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-decoration-none"
                                        >
                                          {item.url}
                                          <i className="bi bi-box-arrow-up-right ms-2 small"></i>
                                        </a>
                                      </span>
                                      <Badge bg="info">{item.status}</Badge>
                                    </div>
                                    <small className="text-muted">
                                      Submitted by {item.submitted_by} on {new Date(item.created_at).toLocaleDateString()}
                                    </small>
                                  </ListGroup.Item>
                                ))}
                              </ListGroup>
                            </div>
                          )}

                          {checkResults.details.incorrectly_formatted.length > 0 && (
                            <div className="mb-3">
                              <h6 className="text-danger">
                                <i className="bi bi-x-circle me-2"></i>
                                Invalid Format ({checkResults.details.incorrectly_formatted.length})
                              </h6>
                              <ListGroup>
                                {checkResults.details.incorrectly_formatted.map((url, idx) => (
                                  <ListGroup.Item key={idx} className="py-2">
                                    <i className="bi bi-x text-danger me-2"></i>
                                    <span className="text-muted">{url}</span>
                                  </ListGroup.Item>
                                ))}
                              </ListGroup>
                              {checkResults.validation_info && (
                                <Alert variant="info" className="mt-2">
                                  <strong>Accepted formats:</strong>
                                  <ul className="mb-0 mt-1">
                                    {checkResults.validation_info.accepted_formats.map((format, idx) => (
                                      <li key={idx}><code>{format}</code></li>
                                    ))}
                                  </ul>
                                </Alert>
                              )}
                            </div>
                          )}
                        </Card.Body>
                        
                        {/* Submit Button for Available URLs */}
                        {getFilteredAvailableUrls().length > 0 && (
                          <Card.Footer>
                            <div className="d-flex justify-content-between align-items-center">
                              <div className="text-muted">
                                Ready to submit {getFilteredAvailableUrls().length} URL(s) with:
                                <strong className="ms-2">{formData.category} / {formData.subcategory}</strong>
                              </div>
                              <Button
                                variant="success"
                                size="lg"
                                onClick={handleSubmitMultiple}
                                disabled={submitting}
                              >
                                {submitting ? (
                                  <>
                                    <Spinner size="sm" className="me-2" />
                                    Submitting...
                                  </>
                                ) : (
                                  <>
                                    <i className="bi bi-upload me-2"></i>
                                    Submit {getFilteredAvailableUrls().length} URLs
                                  </>
                                )}
                              </Button>
                            </div>
                          </Card.Footer>
                        )}
                      </Card>
                    )}
                  </Card.Body>
                </Card>
              </Col>

              <Col lg={4}>
                <Card>
                  <Card.Header>
                    <h5 className="mb-0">Same Category Process</h5>
                  </Card.Header>
                  <Card.Body>
                    <ol className="mb-0">
                      <li>Select category and subcategory for all URLs</li>
                      <li>Paste multiple URLs (one per line)</li>
                      <li>Click "Check URLs" to validate</li>
                      <li>Review the results</li>
                      <li>Submit all valid URLs at once</li>
                    </ol>
                  </Card.Body>
                </Card>

                <Card className="mt-3">
                  <Card.Header>
                    <h5 className="mb-0">Tips</h5>
                  </Card.Header>
                  <Card.Body>
                    <ul className="mb-0">
                      <li>You can paste multiple URLs at once</li>
                      <li>All URLs will use the same category</li>
                      <li>Invalid URLs will be filtered out</li>
                      <li>Duplicate URLs are automatically detected</li>
                      <li>URLs already in review will be shown</li>
                      <li>You can remove URLs before submitting</li>
                    </ul>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </Tab>

          <Tab eventKey="different-categories" title="Submit with Different Categories">
            <Row>
              <Col lg={8}>
                <Card className="url-submission-card">
                  <Card.Header>
                    <h5 className="mb-0">Add Multiple Instagram Users with Different Categories</h5>
                  </Card.Header>
                  <Card.Body>
                    {message.text && activeTab === 'different-categories' && (
                      <Alert 
                        variant={message.type} 
                        dismissible 
                        onClose={() => setMessage({ type: '', text: '' })}
                      >
                        {message.text}
                      </Alert>
                    )}

                    <Form>
                      {/* URL Text Area */}
                      <Form.Group className="mb-3">
                        <Form.Label>Instagram URLs <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={8}
                          placeholder="Enter Instagram URLs, one per line&#10;https://instagram.com/username1&#10;https://instagram.com/username2&#10;..."
                          value={differentCategoriesForm.urlsText}
                          onChange={(e) => setDifferentCategoriesForm(prev => ({ ...prev, urlsText: e.target.value }))}
                          disabled={checking || submitting}
                        />
                        <Form.Text className="text-muted">
                          Enter one Instagram profile URL per line. You'll assign categories individually after checking.
                        </Form.Text>
                      </Form.Group>

                      <div className="d-flex gap-2">
                        <Button
                          variant="primary"
                          onClick={handleCheckUrlsDifferentCategories}
                          disabled={checking || submitting || !differentCategoriesForm.urlsText.trim()}
                        >
                          {checking ? (
                            <>
                              <Spinner size="sm" className="me-2" />
                              Checking URLs...
                            </>
                          ) : (
                            <>
                              <i className="bi bi-search me-2"></i>
                              Check URLs
                            </>
                          )}
                        </Button>

                        <Button
                          variant="outline-secondary"
                          onClick={() => {
                            setDifferentCategoriesForm({
                              urlsText: '',
                              urlCategories: {}
                            });
                            setDifferentCategoriesResults(null);
                            setRemovedUrlsDifferent(new Set());
                            setMessage({ type: '', text: '' });
                          }}
                          disabled={checking || submitting}
                        >
                          Clear
                        </Button>
                      </div>
                    </Form>

                    {/* Check Results with Category Assignment */}
                    {differentCategoriesResults && (
                      <Card className="mt-4">
                        <Card.Header>
                          <h6 className="mb-0">URL Check Results & Category Assignment</h6>
                        </Card.Header>
                        <Card.Body>
                          {/* Summary */}
                          <Row className="mb-3">
                            <Col md={3} className="text-center">
                              <h5>{differentCategoriesResults.summary.correctly_formatted}</h5>
                              <small className="text-muted">Valid Format</small>
                            </Col>
                            <Col md={3} className="text-center">
                              <h5 className="text-danger">{differentCategoriesResults.summary.incorrectly_formatted}</h5>
                              <small className="text-muted">Invalid Format</small>
                            </Col>
                            <Col md={3} className="text-center">
                              <h5 className="text-warning">{differentCategoriesResults.summary.exists_in_dataset}</h5>
                              <small className="text-muted">Already in Dataset</small>
                            </Col>
                            <Col md={3} className="text-center">
                              <h5 className="text-success">{getFilteredAvailableUrlsDifferent().length}</h5>
                              <small className="text-muted">Available to Add</small>
                            </Col>
                          </Row>

                          {/* Category Assignment for Available URLs */}
                          {differentCategoriesResults.details.available_to_add.length > 0 && (
                            <div className="mb-3">
                              <h6 className="text-success mb-3">
                                <i className="bi bi-check-circle me-2"></i>
                                Assign Categories for Available URLs ({getFilteredAvailableUrlsDifferent().length} of {differentCategoriesResults.details.available_to_add.length})
                              </h6>
                              <div className="border rounded p-3">
                                {differentCategoriesResults.details.available_to_add.map((url, idx) => {
                                  const urlData = differentCategoriesForm.urlCategories[url] || {};
                                  const subcategories = urlData.category ? categories[urlData.category] || [] : [];
                                  const isRemoved = removedUrlsDifferent.has(url);
                                  
                                  return (
                                    <div key={idx} className={`${idx > 0 ? 'mt-3 pt-3 border-top' : ''} ${isRemoved ? 'opacity-50' : ''}`}>
                                      <div className="mb-2 d-flex justify-content-between align-items-start">
                                        <a 
                                          href={url} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className={`text-decoration-none fw-bold ${isRemoved ? 'text-decoration-line-through text-muted' : ''}`}
                                        >
                                          {url}
                                          <i className="bi bi-box-arrow-up-right ms-2 small"></i>
                                        </a>
                                        {!isRemoved && (
                                          <Button
                                            variant="outline-danger"
                                            size="sm"
                                            onClick={() => handleRemoveUrlDifferent(url)}
                                            title="Remove this URL"
                                          >
                                            <i className="bi bi-x-lg"></i>
                                          </Button>
                                        )}
                                      </div>
                                      {!isRemoved && (
                                        <Row>
                                          <Col md={4}>
                                            <Form.Select
                                              size="sm"
                                              value={urlData.category || ''}
                                              onChange={(e) => updateUrlCategory(url, 'category', e.target.value)}
                                              disabled={submitting}
                                            >
                                              <option value="">Select category...</option>
                                              {Object.keys(categories).map(category => (
                                                <option key={category} value={category}>
                                                  {category}
                                                </option>
                                              ))}
                                            </Form.Select>
                                          </Col>
                                          <Col md={4}>
                                            <Form.Select
                                              size="sm"
                                              value={urlData.subcategory || ''}
                                              onChange={(e) => updateUrlCategory(url, 'subcategory', e.target.value)}
                                              disabled={!urlData.category || submitting}
                                            >
                                              <option value="">Select subcategory...</option>
                                              {subcategories.map(subcategory => (
                                                <option key={subcategory} value={subcategory}>
                                                  {subcategory}
                                                </option>
                                              ))}
                                            </Form.Select>
                                          </Col>
                                          <Col md={4}>
                                            <Form.Check
                                              type="checkbox"
                                              id={`uncertain-${idx}`}
                                              label="Need admin help"
                                              checked={urlData.uncertain || false}
                                              onChange={(e) => updateUrlCategory(url, 'uncertain', e.target.checked)}
                                              disabled={submitting}
                                            />
                                          </Col>
                                        </Row>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Show other results */}
                          {differentCategoriesResults.details.exists_in_dataset.length > 0 && (
                            <div className="mb-3">
                              <h6 className="text-warning">
                                <i className="bi bi-exclamation-triangle me-2"></i>
                                Already in Dataset ({differentCategoriesResults.details.exists_in_dataset.length})
                              </h6>
                              <ListGroup>
                                {differentCategoriesResults.details.exists_in_dataset.map((url, idx) => (
                                  <ListGroup.Item key={idx} className="py-2">
                                    <i className="bi bi-database text-warning me-2"></i>
                                    {url}
                                  </ListGroup.Item>
                                ))}
                              </ListGroup>
                            </div>
                          )}

                          {differentCategoriesResults.details.incorrectly_formatted.length > 0 && (
                            <div className="mb-3">
                              <h6 className="text-danger">
                                <i className="bi bi-x-circle me-2"></i>
                                Invalid Format ({differentCategoriesResults.details.incorrectly_formatted.length})
                              </h6>
                              <ListGroup>
                                {differentCategoriesResults.details.incorrectly_formatted.map((url, idx) => (
                                  <ListGroup.Item key={idx} className="py-2">
                                    <i className="bi bi-x text-danger me-2"></i>
                                    <span className="text-muted">{url}</span>
                                  </ListGroup.Item>
                                ))}
                              </ListGroup>
                            </div>
                          )}
                        </Card.Body>
                        
                        {/* Submit Button */}
                        {getFilteredAvailableUrlsDifferent().length > 0 && (
                          <Card.Footer>
                            <div className="d-flex justify-content-end">
                              <Button
                                variant="success"
                                size="lg"
                                onClick={handleSubmitDifferentCategories}
                                disabled={submitting}
                              >
                                {submitting ? (
                                  <>
                                    <Spinner size="sm" className="me-2" />
                                    Submitting...
                                  </>
                                ) : (
                                  <>
                                    <i className="bi bi-upload me-2"></i>
                                    Submit {getFilteredAvailableUrlsDifferent().length} URLs with Individual Categories
                                  </>
                                )}
                              </Button>
                            </div>
                          </Card.Footer>
                        )}
                      </Card>
                    )}
                  </Card.Body>
                </Card>
              </Col>

              <Col lg={4}>
                <Card>
                  <Card.Header>
                    <h5 className="mb-0">Individual Categories Process</h5>
                  </Card.Header>
                  <Card.Body>
                    <ol className="mb-0">
                      <li>Paste multiple URLs (one per line)</li>
                      <li>Click "Check URLs" to validate</li>
                      <li>Assign category and subcategory to each available URL</li>
                      <li>Submit all URLs with their individual categories</li>
                    </ol>
                  </Card.Body>
                </Card>

                <Card className="mt-3">
                  <Card.Header>
                    <h5 className="mb-0">Benefits</h5>
                  </Card.Header>
                  <Card.Body>
                    <ul className="mb-0">
                      <li>Assign different categories to each URL</li>
                      <li>Perfect for mixed content batches</li>
                      <li>Mark individual URLs for admin review</li>
                      <li>More accurate categorization</li>
                      <li>Remove unwanted URLs before submitting</li>
                    </ul>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </Tab>

          <Tab eventKey="submissions" title="My Submissions">
            <Row className="mb-4">
              {myStats && (
                <>
                  <Col md={3}>
                    <Card className="stat-card">
                      <Card.Body className="text-center">
                        <h5 className="text-muted">Total Submissions</h5>
                        <h2 className="mb-0">{myStats.user?.total_submissions || 0}</h2>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="stat-card">
                      <Card.Body className="text-center">
                        <h5 className="text-muted">Approved</h5>
                        <h2 className="mb-0 text-success">
                          {myStats.user?.by_status?.approved || 0}
                        </h2>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="stat-card">
                      <Card.Body className="text-center">
                        <h5 className="text-muted">Pending</h5>
                        <h2 className="mb-0 text-warning">
                          {myStats.user?.by_status?.pending || 0}
                        </h2>
                      </Card.Body>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card className="stat-card">
                      <Card.Body className="text-center">
                        <h5 className="text-muted">Approval Rate</h5>
                        <h2 className="mb-0 text-info">
                          {myStats.user?.approval_rate?.toFixed(1) || 0}%
                        </h2>
                      </Card.Body>
                    </Card>
                  </Col>
                </>
              )}
            </Row>

            {/* Category Counts Section */}
            <PendingCategoryCounts 
              categoryCounts={myCategoryCounts}
              labelerInfo={myLabelerInfo}
              loading={categoryCountsLoading}
              error={categoryCountsError}
            />

            <Card>
              <Card.Header>
                <h5 className="mb-0">Recent Submissions</h5>
              </Card.Header>
              <Card.Body className="p-0">
                {loadingSubmissions ? (
                  <div className="text-center py-4">
                    <div className="spinner-border" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <Table responsive striped hover className="mb-0">
                      <thead>
                        <tr>
                          <th>Instagram URL</th>
                          <th>Category</th>
                          <th>Subcategory</th>
                          <th>Status</th>
                          <th>Submitted</th>
                          <th>Reviewed</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {mySubmissions.map((submission) => (
                          <tr key={submission.temp_url_id}>
                            <td>
                              <a href={submission.ig_url} target="_blank" rel="noopener noreferrer">
                                {submission.ig_url.replace('https://instagram.com/', '@').replace('https://www.instagram.com/', '@')}
                              </a>
                            </td>
                            <td>{submission.category}</td>
                            <td>{submission.subcategory}</td>
                            <td>{getStatusBadge(submission.status)}</td>
                            <td>
                              <small>{new Date(submission.created_at).toLocaleDateString()}</small>
                            </td>
                            <td>
                              {submission.reviewed_at ? (
                                <small>{new Date(submission.reviewed_at).toLocaleDateString()}</small>
                              ) : (
                                <small className="text-muted">-</small>
                              )}
                            </td>
                            <td>
                              {(submission.status === 'pending' || submission.status === 'needs_review') && (
                                <Button
                                  variant="primary"
                                  size="sm"
                                  onClick={() => handleEdit(submission)}
                                  title="Edit Category"
                                >
                                  <i className="bi bi-pencil"></i>
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                    {mySubmissions.length === 0 && (
                      <div className="text-center py-3">
                        <p className="text-muted mb-0">No submissions yet</p>
                      </div>
                    )}
                  </div>
                )}
              </Card.Body>
            </Card>

            {message.text && activeTab === 'submissions' && (
              <Alert 
                variant={message.type} 
                dismissible 
                onClose={() => setMessage({ type: '', text: '' })}
                className="mt-3"
              >
                {message.text}
              </Alert>
            )}
          </Tab>
        </Tabs>

        {/* Edit Category Modal */}
        <Modal show={showEditModal} onHide={() => setShowEditModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Edit Submission Category</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="mb-3">
              <strong>URL:</strong> {editingItem?.ig_url}
            </p>
            <p className="mb-3">
              <strong>Current Status:</strong> {editingItem && getStatusBadge(editingItem.status)}
            </p>
            {editingItem?.needs_admin_categorization && (
              <Alert variant="info">
                <i className="bi bi-info-circle me-2"></i>
                <strong>Note:</strong> You previously requested admin help with categorization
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
              <Form.Group className="mb-3">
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
                  {editSubcategories.map(subcategory => (
                    <option key={subcategory} value={subcategory}>
                      {subcategory}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
              <Form.Group>
                <Form.Check
                  type="checkbox"
                  id="edit-uncertain-check"
                  label="I need admin help with categorization"
                  checked={editFormData.needs_admin_categorization}
                  onChange={(e) => setEditFormData({
                    ...editFormData,
                    needs_admin_categorization: e.target.checked
                  })}
                />
              </Form.Group>
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowEditModal(false)}>
              Cancel
            </Button>
            <Button 
              variant="primary" 
              onClick={handleEditSubmit}
              disabled={!editFormData.category || !editFormData.subcategory || processingEdit}
            >
              {processingEdit ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Updating...
                </>
              ) : (
                'Update Category'
              )}
            </Button>
          </Modal.Footer>
        </Modal>
      </Container>
    </>
  );
};

export default SubmitURL;