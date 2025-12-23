import React from 'react';
import { Card, Form, Badge, Spinner, Alert } from 'react-bootstrap';

const BatchSelector = ({ 
  availableBatches, 
  selectedBatches, 
  setSelectedBatches, 
  loadingBatches,
  disabled 
}) => {
  const handleBatchToggle = (batchId) => {
    if (disabled) return;
    
    if (selectedBatches.includes(batchId)) {
      setSelectedBatches(selectedBatches.filter(id => id !== batchId));
    } else {
      setSelectedBatches([...selectedBatches, batchId]);
    }
  };

  const handleSelectAll = () => {
    if (disabled) return;
    
    if (selectedBatches.length === availableBatches.length) {
      setSelectedBatches([]);
    } else {
      setSelectedBatches(availableBatches.map(batch => batch.batch_id));
    }
  };

  return (
    <Card>
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Select Batches</h5>
          <Badge bg="primary">
            {selectedBatches.length} / {availableBatches.length} Selected
          </Badge>
        </div>
      </Card.Header>
      <Card.Body>
        {loadingBatches ? (
          <div className="text-center py-4">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading batches...
          </div>
        ) : availableBatches.length === 0 ? (
          <Alert variant="warning">
            No batches available. Please ensure data has been loaded.
          </Alert>
        ) : (
          <>
            <Form.Check
              type="checkbox"
              id="select-all"
              label={<strong>Select All Batches</strong>}
              checked={selectedBatches.length === availableBatches.length && availableBatches.length > 0}
              onChange={handleSelectAll}
              disabled={disabled}
              className="mb-3"
            />
            <hr />
            <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
              {availableBatches.map((batch) => (
                <Form.Check
                  key={batch.batch_id}
                  type="checkbox"
                  id={`batch-${batch.batch_id}`}
                  className="mb-2"
                  disabled={disabled}
                >
                  <Form.Check.Input
                    type="checkbox"
                    checked={selectedBatches.includes(batch.batch_id)}
                    onChange={() => handleBatchToggle(batch.batch_id)}
                    disabled={disabled}
                  />
                  <Form.Check.Label style={{ width: '100%', cursor: disabled ? 'default' : 'pointer' }}>
                    <div className="d-flex justify-content-between align-items-center">
                      <div>
                        <strong>{batch.batch_id}</strong>
                        {batch.category && (
                          <Badge bg="secondary" className="ms-2">{batch.category}</Badge>
                        )}
                      </div>
                      <div className="text-muted small">
                        {batch.user_count ? `${batch.user_count} users` : ''}
                      </div>
                    </div>
                    {batch.created_at && (
                      <small className="text-muted">
                        Created: {new Date(batch.created_at).toLocaleDateString()}
                      </small>
                    )}
                  </Form.Check.Label>
                </Form.Check>
              ))}
            </div>
          </>
        )}
      </Card.Body>
    </Card>
  );
};

export default BatchSelector;