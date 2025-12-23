import React, { useState, useEffect } from 'react';
import { Modal, Spinner, Alert, ListGroup, Badge, Row, Col, Card, ProgressBar } from 'react-bootstrap';
import { datasetAPI } from '../../../services/api';

const CategoryStatsModal = ({ show, onHide, category }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);

  useEffect(() => {
    if (show && category) {
      fetchCategoryStats();
    }
  }, [show, category]);

  const fetchCategoryStats = async () => {
    try {
      setLoading(true);
      setError('');
      const statsData = await datasetAPI.getCategoryStatistics(category);
      setStats(statsData);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load category statistics');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onHide} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>Category Statistics: {category}</Modal.Title>
      </Modal.Header>
      
      <Modal.Body>
        {loading && (
          <div className="text-center py-5">
            <Spinner animation="border" />
            <p className="mt-2">Loading statistics...</p>
          </div>
        )}

        {error && <Alert variant="danger">{error}</Alert>}

        {stats && !loading && (
          <>
            <Row className="mb-4">
              <Col md={3}>
                <Card className="text-center">
                  <Card.Body>
                    <h4>{stats.total_users}</h4>
                    <small className="text-muted">Total Users</small>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="text-center">
                  <Card.Body>
                    <h4 className="text-success">{stats.downloaded_users || 0}</h4>
                    <small className="text-muted">Downloaded</small>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="text-center">
                  <Card.Body>
                    <h4 className="text-warning">{stats.not_downloaded_users || 0}</h4>
                    <small className="text-muted">Not Downloaded</small>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="text-center">
                  <Card.Body>
                    <h4>{stats.subcategory_count}</h4>
                    <small className="text-muted">Subcategories</small>
                  </Card.Body>
                </Card>
              </Col>
            </Row>

            <h6>Subcategory Distribution:</h6>
            <ListGroup className="mb-3">
              {Object.entries(stats.users_by_subcategory || {}).map(([subcat, data]) => {
                const downloadPercentage = data.total > 0 ? (data.downloaded / data.total * 100) : 0;
                
                return (
                  <ListGroup.Item key={subcat}>
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold">{subcat}</span>
                      <div>
                        <Badge bg="primary" className="me-2">Total: {data.total}</Badge>
                        <Badge bg="success" className="me-2">Downloaded: {data.downloaded}</Badge>
                        <Badge bg="secondary">Pending: {data.not_downloaded}</Badge>
                      </div>
                    </div>
                    <ProgressBar 
                      now={downloadPercentage} 
                      variant={downloadPercentage >= 80 ? 'success' : downloadPercentage >= 50 ? 'info' : 'warning'}
                      label={`${downloadPercentage.toFixed(1)}%`}
                      style={{ height: '15px' }}
                    />
                  </ListGroup.Item>
                );
              })}
            </ListGroup>

            {Object.keys(stats.users_by_batch || {}).length > 0 && (
              <>
                <h6>Distribution by Batch:</h6>
                <div className="d-flex flex-wrap gap-2">
                  {Object.entries(stats.users_by_batch).map(([batchId, count]) => (
                    <Badge key={batchId} bg="info">
                      Batch {batchId.substring(0, 8)}...: {count} users
                    </Badge>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default CategoryStatsModal;