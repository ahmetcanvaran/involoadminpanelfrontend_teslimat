import React from 'react';
import { Card, ProgressBar, Row, Col, Badge, Alert, ListGroup } from 'react-bootstrap';

const ProcessingStatus = ({ isProcessing, processResult }) => {
  const getSuccessRate = () => {
    if (!processResult) return 0;
    const total = processResult.total_users || 0;
    const processed = processResult.processed_users || 0;
    return total > 0 ? ((processed / total) * 100).toFixed(1) : 0;
  };

  const formatTime = (seconds) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const secs = (seconds % 60).toFixed(1);
    return minutes > 0 ? `${minutes}m ${secs}s` : `${secs}s`;
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  return (
    <Card>
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Processing Status</h5>
          <Badge bg={isProcessing ? 'primary' : processResult ? 'success' : 'secondary'}>
            {isProcessing ? 'Processing...' : processResult ? 'Completed' : 'Idle'}
          </Badge>
        </div>
      </Card.Header>
      <Card.Body>
        {isProcessing && (
          <div>
            <div className="mb-3">
              <strong>Processing chunks...</strong>
              <ProgressBar animated striped now={100} className="mt-2" />
            </div>
            <Alert variant="info">
              <i className="bi bi-info-circle me-2"></i>
              Processing may take several minutes depending on the dataset size.
            </Alert>
          </div>
        )}

        {processResult && (
          <div>
            {/* Summary Statistics */}
            <Row className="mb-4">
              <Col md={3}>
                <div className="text-center">
                  <h3 className="text-primary">{processResult.total_chunks || 0}</h3>
                  <small className="text-muted">Total Chunks</small>
                </div>
              </Col>
              <Col md={3}>
                <div className="text-center">
                  <h3 className="text-success">{processResult.processed_users || 0}</h3>
                  <small className="text-muted">Users Processed</small>
                </div>
              </Col>
              <Col md={3}>
                <div className="text-center">
                  <h3 className="text-warning">{processResult.failed_users || 0}</h3>
                  <small className="text-muted">Failed Users</small>
                </div>
              </Col>
              <Col md={3}>
                <div className="text-center">
                  <h3 className="text-info">{getSuccessRate()}%</h3>
                  <small className="text-muted">Success Rate</small>
                </div>
              </Col>
            </Row>

            {/* Processing Details */}
            <Card className="mb-3">
              <Card.Body>
                <h6 className="mb-3">Processing Details</h6>
                <Row>
                  <Col md={6}>
                    <div className="mb-2">
                      <strong>Model:</strong> {processResult.model_name || 'xlm-roberta-base'}
                    </div>
                    <div className="mb-2">
                      <strong>Chunk Size:</strong> {processResult.chunk_size || 512} tokens
                    </div>
                    <div className="mb-2">
                      <strong>Overlap Size:</strong> {processResult.overlap_size || 50} tokens
                    </div>
                  </Col>
                  <Col md={6}>
                    <div className="mb-2">
                      <strong>Start Time:</strong> {formatDateTime(processResult.start_time)}
                    </div>
                    <div className="mb-2">
                      <strong>End Time:</strong> {formatDateTime(processResult.end_time)}
                    </div>
                    <div className="mb-2">
                      <strong>Total Time:</strong> {formatTime(processResult.total_processing_time)}
                    </div>
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Batch Results */}
            {processResult.batch_results && Object.keys(processResult.batch_results).length > 0 && (
              <Card className="mb-3">
                <Card.Body>
                  <h6 className="mb-3">Batch Results</h6>
                  <ListGroup variant="flush">
                    {Object.entries(processResult.batch_results).map(([batchId, result]) => (
                      <ListGroup.Item key={batchId}>
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <strong>{batchId}</strong>
                            <div className="small text-muted">
                              {result.users_processed} users • {result.total_chunks} chunks • {formatTime(result.processing_time)}
                            </div>
                          </div>
                          <div>
                            {result.users_failed > 0 && (
                              <Badge bg="warning" className="me-2">
                                {result.users_failed} failed
                              </Badge>
                            )}
                            <Badge bg="success">Completed</Badge>
                          </div>
                        </div>
                        {result.s3_path && (
                          <div className="mt-1">
                            <small className="text-muted">
                              <i className="bi bi-cloud-check me-1"></i>
                              Saved to: {result.s3_path}
                            </small>
                          </div>
                        )}
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                </Card.Body>
              </Card>
            )}

            {/* Errors */}
            {processResult.errors && processResult.errors.length > 0 && (
              <Alert variant="warning">
                <h6>Processing Errors</h6>
                <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                  {processResult.errors.map((error, index) => (
                    <div key={index} className="mb-2">
                      <strong>{error.batch_id} - {error.ig_url}:</strong> {error.error}
                    </div>
                  ))}
                </div>
              </Alert>
            )}

            {/* Summary Path */}
            {processResult.summary_s3_path && (
              <Alert variant="info">
                <i className="bi bi-file-text me-2"></i>
                Summary saved to: <code>{processResult.summary_s3_path}</code>
              </Alert>
            )}
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default ProcessingStatus;