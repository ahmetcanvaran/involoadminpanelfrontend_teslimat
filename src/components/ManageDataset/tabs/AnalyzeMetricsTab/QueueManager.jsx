import React, { useState } from 'react';
import { Card, Form, Button, Badge, Row, Col, ListGroup, Spinner, Alert } from 'react-bootstrap';
import { FaUserPlus, FaUsers, FaLayerGroup, FaTrash, FaSync } from 'react-icons/fa';

const QueueManager = ({ 
  queueStatus, 
  categories, 
  onAddUsers, 
  onAddCategory, 
  onAddAll, 
  onClearQueue, 
  onRefresh,
  loadingQueue,
  isAnalyzing 
}) => {
  const [userInput, setUserInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [addingUsers, setAddingUsers] = useState(false);

  const handleAddUsers = async () => {
    if (!userInput.trim()) {
      return;
    }

    // Split by newlines and commas, clean up each entry
    const users = userInput
      .split(/[\n,]+/)
      .map(u => u.trim())
      .filter(u => u.length > 0)
      .map(u => {
        // Ensure proper format - add @ if missing
        if (!u.startsWith('@') && !u.includes('instagram.com')) {
          return `@${u}`;
        }
        return u;
      });

    if (users.length === 0) {
      return;
    }

    setAddingUsers(true);
    await onAddUsers(users);
    setUserInput('');
    setAddingUsers(false);
  };

  const handleAddCategory = async () => {
    if (!selectedCategory) {
      return;
    }

    await onAddCategory(selectedCategory);
    setSelectedCategory('');
  };

  const formatCategoryDistribution = () => {
    if (!queueStatus?.categories || Object.keys(queueStatus.categories).length === 0) {
      return null;
    }

    return Object.entries(queueStatus.categories).map(([category, count]) => (
      <Badge key={category} bg="info" className="me-2 mb-2">
        {category}: {count}
      </Badge>
    ));
  };

  const getQueuePreview = () => {
    if (!queueStatus?.queue || queueStatus.queue.length === 0) {
      return null;
    }

    return queueStatus.queue.slice(0, 10).map((user, idx) => (
      <ListGroup.Item key={idx} className="py-1">
        <small>{user}</small>
      </ListGroup.Item>
    ));
  };

  return (
    <div>
      <Card className="mb-3">
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Queue Management</h5>
            <Button 
              variant="outline-primary" 
              size="sm" 
              onClick={onRefresh}
              disabled={loadingQueue || isAnalyzing}
            >
              {loadingQueue ? (
                <>
                  <Spinner size="sm" animation="border" className="me-2" />
                  Loading...
                </>
              ) : (
                <>
                  <FaSync className="me-2" />
                  Refresh
                </>
              )}
            </Button>
          </div>
        </Card.Header>
        <Card.Body>
          {/* Queue Status */}
          <div className="mb-4">
            <h6>Current Queue Status</h6>
            {loadingQueue ? (
              <div className="text-center py-3">
                <Spinner animation="border" />
              </div>
            ) : queueStatus ? (
              <>
                <Alert variant={queueStatus.total_users > 0 ? 'info' : 'secondary'}>
                  <strong>{queueStatus.total_users || 0}</strong> users in queue
                  {queueStatus.is_running && (
                    <Badge bg="warning" className="ms-2">Analysis Running</Badge>
                  )}
                </Alert>
                
                {/* Category Distribution */}
                {queueStatus.total_users > 0 && (
                  <div className="mb-3">
                    <small className="text-muted">Category Distribution:</small>
                    <div className="mt-1">
                      {formatCategoryDistribution()}
                    </div>
                  </div>
                )}

                {/* Queue Preview */}
                {queueStatus.total_users > 0 && (
                  <div>
                    <small className="text-muted">Queue Preview (first 10):</small>
                    <ListGroup className="mt-2" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {getQueuePreview()}
                    </ListGroup>
                    {queueStatus.total_users > 10 && (
                      <small className="text-muted">
                        ... and {queueStatus.total_users - 10} more
                      </small>
                    )}
                  </div>
                )}
              </>
            ) : (
              <Alert variant="secondary">No queue information available</Alert>
            )}
          </div>

          {/* Add Users Section */}
          <div className="mb-4">
            <h6>Add Users to Queue</h6>
            
            {/* Individual Users */}
            <Card className="mb-3">
              <Card.Body>
                <Form.Group className="mb-3">
                  <Form.Label>
                    <FaUserPlus className="me-2" />
                    Add Individual Users
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="Enter Instagram usernames (one per line or comma-separated)&#10;Example: @user1, @user2&#10;Or:&#10;user1&#10;user2"
                    value={userInput}
                    onChange={(e) => setUserInput(e.target.value)}
                    disabled={isAnalyzing}
                  />
                  <Form.Text className="text-muted">
                    Enter usernames with or without @ symbol
                  </Form.Text>
                </Form.Group>
                <Button 
                  variant="primary"
                  onClick={handleAddUsers}
                  disabled={!userInput.trim() || isAnalyzing || addingUsers}
                >
                  {addingUsers ? (
                    <>
                      <Spinner size="sm" animation="border" className="me-2" />
                      Adding...
                    </>
                  ) : (
                    'Add Users'
                  )}
                </Button>
              </Card.Body>
            </Card>

            {/* Category Selection */}
            <Card className="mb-3">
              <Card.Body>
                <Form.Group className="mb-3">
                  <Form.Label>
                    <FaLayerGroup className="me-2" />
                    Add by Category
                  </Form.Label>
                  <Row>
                    <Col sm={8}>
                      <Form.Select
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        disabled={isAnalyzing}
                      >
                        <option value="">Select a category...</option>
                        {categories.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </Form.Select>
                    </Col>
                    <Col sm={4}>
                      <Button 
                        variant="primary"
                        onClick={handleAddCategory}
                        disabled={!selectedCategory || isAnalyzing}
                        className="w-100"
                      >
                        Add Category
                      </Button>
                    </Col>
                  </Row>
                </Form.Group>
              </Card.Body>
            </Card>

            {/* Bulk Actions */}
            <Card>
              <Card.Body>
                <h6 className="mb-3">Bulk Actions</h6>
                <div className="d-grid gap-2 d-md-flex">
                  <Button 
                    variant="success"
                    onClick={onAddAll}
                    disabled={isAnalyzing}
                  >
                    <FaUsers className="me-2" />
                    Add All Users
                  </Button>
                  <Button 
                    variant="danger"
                    onClick={onClearQueue}
                    disabled={isAnalyzing || queueStatus?.total_users === 0}
                  >
                    <FaTrash className="me-2" />
                    Clear Queue
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
};

export default QueueManager;