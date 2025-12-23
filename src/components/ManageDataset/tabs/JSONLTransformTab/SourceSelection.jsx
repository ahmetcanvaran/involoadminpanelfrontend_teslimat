import React, { useState } from 'react';
import { Form, Button, Badge, Row, Col, Card, Spinner, Alert } from 'react-bootstrap';

const SourceSelection = ({ 
  availableBatches, 
  selectedBatches, 
  setSelectedBatches,
  onLoadChunkSummaries,
  chunkSummaries,
  loadingChunkSummaries
}) => {
  const [selectAll, setSelectAll] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');

  // Get unique categories from batches
  const categories = [...new Set(availableBatches.map(batch => batch.category).filter(Boolean))];

  // Filter batches based on selected category
  const filteredBatches = filterCategory === 'all' 
    ? availableBatches 
    : availableBatches.filter(batch => batch.category === filterCategory);

  const handleSelectAll = (checked) => {
    setSelectAll(checked);
    if (checked) {
      setSelectedBatches(filteredBatches.map(batch => batch.id));
    } else {
      setSelectedBatches([]);
    }
  };

  const handleBatchToggle = (batchId) => {
    if (selectedBatches.includes(batchId)) {
      setSelectedBatches(selectedBatches.filter(id => id !== batchId));
      setSelectAll(false);
    } else {
      const newSelection = [...selectedBatches, batchId];
      setSelectedBatches(newSelection);
      setSelectAll(newSelection.length === filteredBatches.length);
    }
  };

  const handleCategoryFilter = (category) => {
    setFilterCategory(category);
    setSelectedBatches([]);
    setSelectAll(false);
  };

  const getTotalUsers = () => {
    return selectedBatches.reduce((total, batchId) => {
      const batch = availableBatches.find(b => b.id === batchId);
      return total + (batch?.user_count || 0);
    }, 0);
  };

  return (
    <div>
      <h6>Select Source Data</h6>
      
      {/* Category Filter */}
      {categories.length > 0 && (
        <Form.Group className="mb-3">
          <Form.Label>Filter by Category</Form.Label>
          <Form.Select 
            value={filterCategory} 
            onChange={(e) => handleCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </Form.Select>
        </Form.Group>
      )}

      {/* Chunk Summaries */}
      {chunkSummaries && Object.keys(chunkSummaries).length > 0 && (
        <Card className="mb-3">
          <Card.Header>
            <strong>Existing Chunk Summaries</strong>
          </Card.Header>
          <Card.Body style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {Object.entries(chunkSummaries)
              .sort((a, b) => b[0].localeCompare(a[0])) // Sort by timestamp descending
              .map(([timestamp, summary]) => (
                <Alert variant="info" key={timestamp} className="mb-2">
                  <div className="d-flex justify-content-between align-items-start">
                    <div>
                      <strong>Session: {timestamp}</strong>
                      <div className="mt-1">
                        <Badge bg="primary" className="me-2">
                          {summary.processed_users || summary.total_users} users
                        </Badge>
                        <Badge bg="success" className="me-2">
                          {summary.total_chunks} chunks
                        </Badge>
                        {summary.failed_users > 0 && (
                          <Badge bg="danger" className="me-2">
                            {summary.failed_users} failed
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1">
                        <small className="text-muted">
                          Model: {summary.model_name} | 
                          Chunk size: {summary.chunk_size} | 
                          Overlap: {summary.overlap_size}
                        </small>
                      </div>
                      {summary.batch_results && (
                        <div className="mt-2">
                          <small className="text-muted">
                            {Object.keys(summary.batch_results).length} batches processed
                          </small>
                        </div>
                      )}
                    </div>
                    <div className="text-end">
                      <small className="text-muted">
                        {summary.start_time && new Date(summary.start_time).toLocaleString()}
                      </small>
                    </div>
                  </div>
                </Alert>
              ))}
          </Card.Body>
        </Card>
      )}

      {/* Load Chunk Summaries Button */}
      <div className="mb-3">
        <Button 
          variant="outline-info" 
          size="sm"
          onClick={onLoadChunkSummaries}
          disabled={loadingChunkSummaries}
        >
          {loadingChunkSummaries ? (
            <>
              <Spinner size="sm" animation="border" className="me-2" />
              Loading...
            </>
          ) : (
            'Check Existing Chunks'
          )}
        </Button>
      </div>

      {/* Batch Selection */}
      <Card className="mb-3">
        <Card.Body style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {filteredBatches.length === 0 ? (
            <p className="text-muted">No batches available</p>
          ) : (
            <>
              <Form.Check 
                type="checkbox"
                id="select-all"
                label={`Select All (${filteredBatches.length} batches)`}
                checked={selectAll}
                onChange={(e) => handleSelectAll(e.target.checked)}
                className="mb-3 fw-bold"
              />
              
              <div className="batch-list">
                {filteredBatches.map(batch => (
                  <Form.Check
                    key={batch.id}
                    type="checkbox"
                    id={`batch-${batch.id}`}
                    checked={selectedBatches.includes(batch.id)}
                    onChange={() => handleBatchToggle(batch.id)}
                    className="mb-2"
                  >
                    <Form.Check.Input 
                      type="checkbox"
                      checked={selectedBatches.includes(batch.id)}
                      onChange={() => handleBatchToggle(batch.id)}
                    />
                    <Form.Check.Label style={{ width: '100%', cursor: 'pointer' }}>
                      <Row>
                        <Col xs={6}>
                          <strong>{batch.id}</strong>
                        </Col>
                        <Col xs={3}>
                          <Badge bg="info">{batch.user_count || 0} users</Badge>
                        </Col>
                        <Col xs={3}>
                          {batch.category && (
                            <Badge bg="secondary">{batch.category}</Badge>
                          )}
                        </Col>
                      </Row>
                    </Form.Check.Label>
                  </Form.Check>
                ))}
              </div>
            </>
          )}
        </Card.Body>
      </Card>

      {/* Selection Summary */}
      {selectedBatches.length > 0 && (
        <Alert variant="success">
          <strong>Selected:</strong> {selectedBatches.length} batch{selectedBatches.length !== 1 ? 'es' : ''} 
          {' '}with approximately {getTotalUsers()} users total
        </Alert>
      )}
    </div>
  );
};

export default SourceSelection;