import React, { useState } from 'react';
import { 
  Card, 
  Button, 
  Form, 
  Row, 
  Col, 
  Badge, 
  Alert,
  ListGroup,
  Spinner
} from 'react-bootstrap';

const QueueManagementPanel = ({
  queueState,
  categoryStats,
  onAddAllUsers,
  onAddCategory,
  onClearQueue,
  loading,
  isAnalysisRunning
}) => {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [showQueueUsers, setShowQueueUsers] = useState(false);

  const handleAddCategory = () => {
    if (selectedCategory) {
      onAddCategory(selectedCategory);
      setSelectedCategory('');
    }
  };

  const categories = categoryStats?.categories 
    ? Object.keys(categoryStats.categories)
    : [];

  return (
    <Card className="mb-4">
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Queue Management</h5>
          <div className="d-flex gap-2">
            <Badge bg="info" className="fs-6">
              Queue Size: {queueState.size}
            </Badge>
            {isAnalysisRunning && (
              <Badge bg="warning" className="fs-6">
                Analysis Running
              </Badge>
            )}
          </div>
        </div>
      </Card.Header>
      <Card.Body>
        {isAnalysisRunning && (
          <Alert variant="warning" className="mb-3">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            Analysis is currently running. Queue modifications are disabled.
          </Alert>
        )}

        <Row className="mb-3">
          <Col md={4}>
            <div className="d-grid">
              <Button 
                variant="primary" 
                onClick={onAddAllUsers}
                disabled={loading || isAnalysisRunning}
                className="mb-2"
              >
                {loading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Loading...
                  </>
                ) : (
                  <>
                    <i className="bi bi-people-fill me-2"></i>
                    Add All Users
                  </>
                )}
              </Button>
              <small className="text-muted text-center">
                Add all downloaded users to the queue
              </small>
            </div>
          </Col>
          
          <Col md={4}>
            <Form.Group>
              <Form.Select 
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                disabled={loading || isAnalysisRunning}
                className="mb-2"
              >
                <option value="">Select Category</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </Form.Select>
              <Button 
                variant="success" 
                onClick={handleAddCategory}
                disabled={!selectedCategory || loading || isAnalysisRunning}
                className="w-100"
              >
                <i className="bi bi-folder-plus me-2"></i>
                Add Category
              </Button>
            </Form.Group>
          </Col>
          
          <Col md={4}>
            <div className="d-grid">
              <Button 
                variant="danger" 
                onClick={onClearQueue}
                disabled={loading || isAnalysisRunning || queueState.size === 0}
                className="mb-2"
              >
                <i className="bi bi-trash-fill me-2"></i>
                Clear Queue
              </Button>
              <small className="text-muted text-center">
                Remove all users from the queue
              </small>
            </div>
          </Col>
        </Row>

        {queueState.size > 0 && (
          <div className="mt-3">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6>Queue Status</h6>
              <Button 
                variant="link" 
                size="sm"
                onClick={() => setShowQueueUsers(!showQueueUsers)}
              >
                {showQueueUsers ? 'Hide' : 'Show'} Users ({queueState.size})
              </Button>
            </div>
            
            {showQueueUsers && queueState.users.length > 0 && (
              <Card className="border">
                <Card.Body style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  <ListGroup variant="flush">
                    {queueState.users.slice(0, 50).map((user, index) => (
                      <ListGroup.Item key={index} className="px-2 py-1">
                        <small>{user}</small>
                      </ListGroup.Item>
                    ))}
                    {queueState.users.length > 50 && (
                      <ListGroup.Item className="px-2 py-1 text-muted">
                        <small>... and {queueState.users.length - 50} more users</small>
                      </ListGroup.Item>
                    )}
                  </ListGroup>
                </Card.Body>
              </Card>
            )}
          </div>
        )}

        {queueState.size === 0 && !loading && (
          <Alert variant="info" className="mb-0 mt-3">
            <i className="bi bi-info-circle me-2"></i>
            Queue is empty. Add users to begin analysis.
          </Alert>
        )}
      </Card.Body>
    </Card>
  );
};

export default QueueManagementPanel;