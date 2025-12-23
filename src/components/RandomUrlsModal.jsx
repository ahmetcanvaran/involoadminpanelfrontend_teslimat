// src/components/RandomUrlsModal.jsx
import React, { useState, useEffect } from 'react';
import {
  Modal,
  Card,
  Row,
  Col,
  Badge,
  Button,
  Spinner,
  Alert,
  Form,
  Accordion,
  OverlayTrigger,
  Tooltip,
  Nav,
  Tab
} from 'react-bootstrap';
import { temporaryUrlsAPI } from '../services/api';

const RandomUrlsModal = ({ show, onHide, labelerId, labelerInfo }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [countPerCategory, setCountPerCategory] = useState(3);
  const [statusFilter, setStatusFilter] = useState('');
  const [activeTab, setActiveTab] = useState('');

  useEffect(() => {
    if (show && labelerId) {
      fetchRandomUrls();
    }
  }, [show, labelerId, countPerCategory, statusFilter]);

  useEffect(() => {
    // Set the first category as active tab when data loads
    if (data && data.categories && Object.keys(data.categories).length > 0) {
      setActiveTab(Object.keys(data.categories)[0]);
    }
  }, [data]);

  const fetchRandomUrls = async () => {
    try {
      setLoading(true);
      setError('');
      
      const params = {
        count_per_category: countPerCategory
      };
      
      if (statusFilter) {
        params.status = statusFilter;
      }

      const response = await temporaryUrlsAPI.getRandomUrlsByLabeler(labelerId, params);
      
      if (response.status === 'success') {
        setData(response.data);
      } else {
        setError(response.message || 'Failed to load random URLs');
      }
    } catch (err) {
      console.error('Error fetching random URLs:', err);
      setError(err.response?.data?.message || 'Failed to load random URLs');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      'pending': { bg: 'warning', text: 'Pending' },
      'approved': { bg: 'success', text: 'Approved' },
      'rejected': { bg: 'danger', text: 'Rejected' },
      'needs_review': { bg: 'info', text: 'Needs Review' }
    };
    
    const config = statusConfig[status] || { bg: 'secondary', text: status };
    
    return <Badge bg={config.bg}>{config.text}</Badge>;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderUrlCard = (url) => {
    return (
      <Card key={url.temp_url_id} className="mb-3 shadow-sm">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-start mb-2">
            <div className="flex-grow-1">
              <h6 className="mb-1">
                <a 
                  href={url.ig_url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-decoration-none"
                >
                  {url.ig_url}
                  <i className="bi bi-box-arrow-up-right ms-2 small"></i>
                </a>
              </h6>
              <div className="d-flex gap-2 align-items-center">
                <Badge bg="info" className="badge-category">
                  {url.category}
                </Badge>
                <Badge bg="secondary" className="badge-subcategory">
                  {url.subcategory}
                </Badge>
                {getStatusBadge(url.status)}
                {url.needs_admin_categorization && (
                  <OverlayTrigger
                    placement="top"
                    overlay={<Tooltip>Labeler requested categorization help</Tooltip>}
                  >
                    <Badge bg="warning" text="dark">
                      <i className="bi bi-question-circle"></i>
                    </Badge>
                  </OverlayTrigger>
                )}
              </div>
            </div>
          </div>
          
          <Row className="small text-muted mt-2">
            <Col md={6}>
              <i className="bi bi-calendar3 me-1"></i>
              Submitted: {formatDate(url.created_at)}
            </Col>
            {url.reviewed_at && (
              <Col md={6}>
                <i className="bi bi-check2-circle me-1"></i>
                Reviewed: {formatDate(url.reviewed_at)}
              </Col>
            )}
          </Row>
          
          {url.rejection_reason && (
            <Alert variant="danger" className="mt-2 mb-0 py-1 px-2 small">
              <i className="bi bi-x-circle me-1"></i>
              {url.rejection_reason}
            </Alert>
          )}
        </Card.Body>
      </Card>
    );
  };

  const renderContent = () => {
    if (loading) {
      return (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 mb-0">Loading random URLs...</p>
        </div>
      );
    }

    if (error) {
      return (
        <Alert variant="danger">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </Alert>
      );
    }

    if (!data || !data.categories || Object.keys(data.categories).length === 0) {
      return (
        <div className="text-center py-5">
          <i className="bi bi-inbox text-muted" style={{ fontSize: '3rem' }}></i>
          <p className="mt-2 mb-0 text-muted">
            No URLs found for this labeler
            {statusFilter && ` with status: ${statusFilter}`}
          </p>
        </div>
      );
    }

    const categoryEntries = Object.entries(data.categories);

    return (
      <>
        {/* Summary Stats */}
        <Row className="mb-4">
          <Col>
            <Card className="bg-light">
              <Card.Body className="py-3">
                <Row className="text-center">
                  <Col md={3}>
                    <small className="text-muted">Total URLs Shown</small>
                    <h5 className="mb-0">{data.summary?.total_urls || 0}</h5>
                  </Col>
                  <Col md={3}>
                    <small className="text-muted">Categories</small>
                    <h5 className="mb-0">{data.summary?.total_categories || 0}</h5>
                  </Col>
                  <Col md={3}>
                    <small className="text-muted">Subcategories</small>
                    <h5 className="mb-0">{data.summary?.total_subcategories || 0}</h5>
                  </Col>
                  <Col md={3}>
                    <small className="text-muted">Per Category</small>
                    <h5 className="mb-0">{data.summary?.urls_per_category || 0}</h5>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>

        {/* Categories Tabs */}
        <Tab.Container activeKey={activeTab} onSelect={setActiveTab}>
          <Nav variant="tabs" className="mb-3">
            {categoryEntries.map(([categoryName, categoryData]) => (
              <Nav.Item key={categoryName}>
                <Nav.Link eventKey={categoryName}>
                  {categoryName}
                  <Badge bg="primary" className="ms-2">
                    {categoryData.total_urls}
                  </Badge>
                </Nav.Link>
              </Nav.Item>
            ))}
          </Nav>

          <Tab.Content>
            {categoryEntries.map(([categoryName, categoryData]) => (
              <Tab.Pane key={categoryName} eventKey={categoryName}>
                <Accordion defaultActiveKey="0">
                  {Object.entries(categoryData.subcategories).map(([subcategory, subcatData], index) => (
                    <Accordion.Item key={subcategory} eventKey={String(index)}>
                      <Accordion.Header>
                        <div className="d-flex justify-content-between align-items-center w-100 me-2">
                          <span>{subcategory}</span>
                          <div>
                            <Badge bg="secondary" className="me-2">
                              {subcatData.random_urls.length} shown
                            </Badge>
                            <Badge bg="light" text="dark">
                              {subcatData.total_available} total
                            </Badge>
                          </div>
                        </div>
                      </Accordion.Header>
                      <Accordion.Body>
                        {subcatData.random_urls.map(url => renderUrlCard(url))}
                      </Accordion.Body>
                    </Accordion.Item>
                  ))}
                </Accordion>
              </Tab.Pane>
            ))}
          </Tab.Content>
        </Tab.Container>
      </>
    );
  };

  return (
    <Modal show={show} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton>
        <Modal.Title>
          <i className="bi bi-shuffle me-2"></i>
          Random URLs Sample
          {labelerInfo && (
            <small className="text-muted ms-2">
              - {labelerInfo.full_name || labelerInfo.username}
            </small>
          )}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {/* Controls */}
        <Row className="mb-3">
          <Col md={6}>
            <Form.Group>
              <Form.Label>URLs per category</Form.Label>
              <Form.Select
                value={countPerCategory}
                onChange={(e) => setCountPerCategory(parseInt(e.target.value))}
                disabled={loading}
              >
                {[1, 2, 3, 5, 10].map(num => (
                  <option key={num} value={num}>{num}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          <Col md={6}>
            <Form.Group>
              <Form.Label>Filter by status</Form.Label>
              <Form.Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                disabled={loading}
              >
                <option value="">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="needs_review">Needs Review</option>
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>

        {/* Content */}
        {renderContent()}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
        <Button 
          variant="primary" 
          onClick={fetchRandomUrls}
          disabled={loading}
        >
          <i className="bi bi-arrow-clockwise me-2"></i>
          Refresh
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default RandomUrlsModal;