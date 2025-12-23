import React, { useState } from 'react';
import { Row, Col, Card, Form, Button, Badge, ListGroup, Spinner, Alert } from 'react-bootstrap';
import { FaUserPlus, FaUsers, FaLayerGroup, FaTrash, FaSync, FaLink } from 'react-icons/fa';

const DualQueueManager = ({
  // Text Queue Props
  textQueueState,
  textQueueLoading,
  onAddUsersToTextQueue,
  onAddCategoryToTextQueue,
  onAddAllToTextQueue,
  onClearTextQueue,
  onRefreshTextQueue,
  isTextAnalyzing,
  
  // Metrics Queue Props
  metricsQueueStatus,
  metricsQueueLoading,
  onAddUsersToMetricsQueue,
  onAddCategoryToMetricsQueue,
  onAddAllToMetricsQueue,
  onClearMetricsQueue,
  onRefreshMetricsQueue,
  isMetricsAnalyzing,
  
  // Shared Props
  categories,
  setError,
  setSuccessMessage
}) => {
  const [userInput, setUserInput] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [addToBothQueues, setAddToBothQueues] = useState(false);
  const [addingUsers, setAddingUsers] = useState(false);

  const handleAddUsers = async () => {
    if (!userInput.trim()) {
      return;
    }

    const users = userInput
      .split(/[\n,]+/)
      .map(u => u.trim())
      .filter(u => u.length > 0)
      .map(u => {
        if (!u.startsWith('@') && !u.includes('instagram.com')) {
          return `@${u}`;
        }
        return u;
      });

    if (users.length === 0) {
      return;
    }

    setAddingUsers(true);
    
    try {
      if (addToBothQueues) {
        // Add to both queues
        await Promise.all([
          onAddUsersToTextQueue(users),
          onAddUsersToMetricsQueue(users)
        ]);
        setSuccessMessage(`Added ${users.length} users to both queues`);
      } else {
        // Show modal or selection for which queue
        // For now, default to text queue
        await onAddUsersToTextQueue(users);
        setSuccessMessage(`Added ${users.length} users to text analysis queue`);
      }
      setUserInput('');
    } catch (err) {
      setError('Failed to add users to queue(s)');
    } finally {
      setAddingUsers(false);
    }
  };

  const handleAddCategory = async (targetQueue) => {
    if (!selectedCategory) {
      return;
    }

    try {
      if (addToBothQueues) {
        await Promise.all([
          onAddCategoryToTextQueue(selectedCategory),
          onAddCategoryToMetricsQueue(selectedCategory)
        ]);
        setSuccessMessage(`Added ${selectedCategory} category to both queues`);
      } else if (targetQueue === 'text') {
        await onAddCategoryToTextQueue(selectedCategory);
        setSuccessMessage(`Added ${selectedCategory} category to text analysis queue`);
      } else if (targetQueue === 'metrics') {
        await onAddCategoryToMetricsQueue(selectedCategory);
        setSuccessMessage(`Added ${selectedCategory} category to metrics analysis queue`);
      }
      setSelectedCategory('');
    } catch (err) {
      setError('Failed to add category to queue(s)');
    }
  };

  const handleAddAll = async (targetQueue) => {
    try {
      if (addToBothQueues) {
        await Promise.all([
          onAddAllToTextQueue(),
          onAddAllToMetricsQueue()
        ]);
        setSuccessMessage('Added all users to both queues');
      } else if (targetQueue === 'text') {
        await onAddAllToTextQueue();
        setSuccessMessage('Added all users to text analysis queue');
      } else if (targetQueue === 'metrics') {
        await onAddAllToMetricsQueue();
        setSuccessMessage('Added all users to metrics analysis queue');
      }
    } catch (err) {
      setError('Failed to add all users to queue(s)');
    }
  };

  const formatCategoryDistribution = (categories) => {
    if (!categories || Object.keys(categories).length === 0) {
      return null;
    }

    return Object.entries(categories).slice(0, 5).map(([category, count]) => (
      <Badge key={category} bg="info" className="me-1 mb-1">
        {category}: {count}
      </Badge>
    ));
  };

  return (
    <div className="mb-4">
      <h4 className="mb-3">Queue Management</h4>
      
      {/* Add Users Section */}
      <Card className="mb-3">
        <Card.Body>
          <h6 className="mb-3">Add Users to Queues</h6>
          
          <Form.Group className="mb-3">
            <Form.Label>
              <FaUserPlus className="me-2" />
              Instagram Users
            </Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              placeholder="Enter Instagram usernames (one per line or comma-separated)"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              disabled={isTextAnalyzing || isMetricsAnalyzing}
            />
            <Form.Text className="text-muted">
              Enter usernames with or without @ symbol
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              id="add-to-both"
              label={
                <>
                  <FaLink className="me-2" />
                  Add to both queues simultaneously
                </>
              }
              checked={addToBothQueues}
              onChange={(e) => setAddToBothQueues(e.target.checked)}
            />
          </Form.Group>

          <Button 
            variant="primary"
            onClick={handleAddUsers}
            disabled={!userInput.trim() || isTextAnalyzing || isMetricsAnalyzing || addingUsers}
          >
            {addingUsers ? (
              <>
                <Spinner size="sm" animation="border" className="me-2" />
                Adding...
              </>
            ) : (
              `Add Users ${addToBothQueues ? 'to Both Queues' : ''}`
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
            <Form.Select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              disabled={isTextAnalyzing || isMetricsAnalyzing}
            >
              <option value="">Select a category...</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </Form.Select>
          </Form.Group>
          
          <div className="d-flex gap-2">
            {!addToBothQueues && (
              <>
                <Button 
                  variant="outline-success"
                  onClick={() => handleAddCategory('text')}
                  disabled={!selectedCategory || isTextAnalyzing}
                >
                  Add to Text Queue
                </Button>
                <Button 
                  variant="outline-primary"
                  onClick={() => handleAddCategory('metrics')}
                  disabled={!selectedCategory || isMetricsAnalyzing}
                >
                  Add to Metrics Queue
                </Button>
              </>
            )}
            {addToBothQueues && (
              <Button 
                variant="primary"
                onClick={() => handleAddCategory('both')}
                disabled={!selectedCategory || isTextAnalyzing || isMetricsAnalyzing}
              >
                Add Category to Both Queues
              </Button>
            )}
          </div>
        </Card.Body>
      </Card>

      {/* Queue Status Display */}
      <Row>
        {/* Text Analysis Queue */}
        <Col lg={6}>
          <Card className="mb-3">
            <Card.Header className="bg-success text-white">
              <div className="d-flex justify-content-between align-items-center">
                <h6 className="mb-0">Text Analysis Queue</h6>
                <Button 
                  variant="light" 
                  size="sm" 
                  onClick={onRefreshTextQueue}
                  disabled={textQueueLoading || isTextAnalyzing}
                >
                  {textQueueLoading ? (
                    <Spinner size="sm" animation="border" />
                  ) : (
                    <FaSync />
                  )}
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {textQueueLoading ? (
                <div className="text-center py-3">
                  <Spinner animation="border" />
                </div>
              ) : (
                <>
                  <Alert variant={textQueueState.size > 0 ? 'info' : 'secondary'}>
                    <strong>{textQueueState.size || 0}</strong> users in queue
                    {textQueueState.isRunning && (
                      <Badge bg="warning" className="ms-2">Analysis Running</Badge>
                    )}
                  </Alert>
                  
                  {textQueueState.users && textQueueState.users.length > 0 && (
                    <div>
                      <small className="text-muted">Queue Preview (first 5):</small>
                      <ListGroup className="mt-2" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                        {textQueueState.users.slice(0, 5).map((user, idx) => (
                          <ListGroup.Item key={idx} className="py-1">
                            <small>{user}</small>
                          </ListGroup.Item>
                        ))}
                      </ListGroup>
                      {textQueueState.users.length > 5 && (
                        <small className="text-muted">
                          ... and {textQueueState.users.length - 5} more
                        </small>
                      )}
                    </div>
                  )}
                  
                  <div className="mt-3 d-flex gap-2">
                    <Button 
                      variant="success"
                      size="sm"
                      onClick={() => handleAddAll('text')}
                      disabled={isTextAnalyzing}
                    >
                      <FaUsers className="me-2" />
                      Add All
                    </Button>
                    <Button 
                      variant="danger"
                      size="sm"
                      onClick={onClearTextQueue}
                      disabled={isTextAnalyzing || textQueueState.size === 0}
                    >
                      <FaTrash className="me-2" />
                      Clear
                    </Button>
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>

        {/* Metrics Analysis Queue */}
        <Col lg={6}>
          <Card className="mb-3">
            <Card.Header className="bg-primary text-white">
              <div className="d-flex justify-content-between align-items-center">
                <h6 className="mb-0">Metrics Analysis Queue</h6>
                <Button 
                  variant="light" 
                  size="sm" 
                  onClick={onRefreshMetricsQueue}
                  disabled={metricsQueueLoading || isMetricsAnalyzing}
                >
                  {metricsQueueLoading ? (
                    <Spinner size="sm" animation="border" />
                  ) : (
                    <FaSync />
                  )}
                </Button>
              </div>
            </Card.Header>
            <Card.Body>
              {metricsQueueLoading ? (
                <div className="text-center py-3">
                  <Spinner animation="border" />
                </div>
              ) : metricsQueueStatus ? (
                <>
                  <Alert variant={metricsQueueStatus.total_users > 0 ? 'info' : 'secondary'}>
                    <strong>{metricsQueueStatus.total_users || 0}</strong> users in queue
                    {metricsQueueStatus.is_running && (
                      <Badge bg="warning" className="ms-2">Analysis Running</Badge>
                    )}
                  </Alert>
                  
                  {metricsQueueStatus.total_users > 0 && metricsQueueStatus.categories && (
                    <div className="mb-3">
                      <small className="text-muted">Category Distribution:</small>
                      <div className="mt-1">
                        {formatCategoryDistribution(metricsQueueStatus.categories)}
                        {Object.keys(metricsQueueStatus.categories).length > 5 && (
                          <Badge bg="secondary">
                            +{Object.keys(metricsQueueStatus.categories).length - 5} more
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {metricsQueueStatus.queue && metricsQueueStatus.queue.length > 0 && (
                    <div>
                      <small className="text-muted">Queue Preview (first 5):</small>
                      <ListGroup className="mt-2" style={{ maxHeight: '150px', overflowY: 'auto' }}>
                        {metricsQueueStatus.queue.slice(0, 5).map((user, idx) => (
                          <ListGroup.Item key={idx} className="py-1">
                            <small>{user}</small>
                          </ListGroup.Item>
                        ))}
                      </ListGroup>
                      {metricsQueueStatus.queue.length > 5 && (
                        <small className="text-muted">
                          ... and {metricsQueueStatus.queue.length - 5} more
                        </small>
                      )}
                    </div>
                  )}
                  
                  <div className="mt-3 d-flex gap-2">
                    <Button 
                      variant="primary"
                      size="sm"
                      onClick={() => handleAddAll('metrics')}
                      disabled={isMetricsAnalyzing}
                    >
                      <FaUsers className="me-2" />
                      Add All
                    </Button>
                    <Button 
                      variant="danger"
                      size="sm"
                      onClick={onClearMetricsQueue}
                      disabled={isMetricsAnalyzing || metricsQueueStatus?.total_users === 0}
                    >
                      <FaTrash className="me-2" />
                      Clear
                    </Button>
                  </div>
                </>
              ) : (
                <Alert variant="secondary">No queue information available</Alert>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DualQueueManager;