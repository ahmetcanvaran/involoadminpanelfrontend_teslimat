import React from 'react';
import { Card, Spinner, Alert, Badge, ListGroup, ProgressBar } from 'react-bootstrap';
import { FaCheckCircle, FaClock, FaFileAlt, FaUsers, FaDatabase } from 'react-icons/fa';

const ProcessingStatus = ({ isProcessing, processStep, processResult }) => {
  const formatNumber = (num) => {
    if (!num) return '0';
    return num.toLocaleString();
  };

  const formatTime = (seconds) => {
    if (!seconds) return 'N/A';
    if (seconds < 60) return `${Math.round(seconds)}s`;
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.round(seconds % 60);
    return `${minutes}m ${remainingSeconds}s`;
  };

  const formatBytes = (bytes) => {
    if (!bytes) return 'N/A';
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
    <Card>
      <Card.Header>
        <h5>Processing Status</h5>
      </Card.Header>
      <Card.Body>
        {isProcessing ? (
          <>
            <div className="text-center mb-4">
              <Spinner animation="border" variant="primary" size="lg" />
            </div>
            <Alert variant="info">
              <FaClock /> {processStep || 'Processing...'}
            </Alert>
            <ProgressBar animated now={100} variant="info" />
          </>
        ) : processResult ? (
          <>
            <Alert variant="success">
              <FaCheckCircle /> Transformation completed successfully!
            </Alert>
            
            {/* Timestamp */}
            {processResult.timestamp && (
              <div className="mb-3">
                <strong>Dataset ID:</strong>
                <Badge bg="primary" className="ms-2">{processResult.timestamp}</Badge>
              </div>
            )}

            {/* Output Files */}
            {processResult.output_files && (
              <Card className="mb-3">
                <Card.Header className="bg-light">
                  <FaFileAlt /> Output Files
                </Card.Header>
                <ListGroup variant="flush">
                  {Object.entries(processResult.output_files).map(([split, fileInfo]) => (
                    <ListGroup.Item key={split}>
                      <div className="d-flex justify-content-between align-items-center">
                        <div>
                          <Badge bg={split === 'train' ? 'primary' : split === 'val' ? 'warning' : 'success'} className="me-2">
                            {split.toUpperCase()}
                          </Badge>
                          <small className="text-muted">{fileInfo.num_chunks} chunks</small>
                        </div>
                        <Badge bg="secondary">{formatBytes(fileInfo.size_bytes)}</Badge>
                      </div>
                      {fileInfo.path && (
                        <small className="text-muted d-block mt-1">
                          <code>{fileInfo.path}</code>
                        </small>
                      )}
                    </ListGroup.Item>
                  ))}
                </ListGroup>
              </Card>
            )}

            {/* Statistics */}
            {processResult.statistics && (
              <Card>
                <Card.Header className="bg-light">
                  <FaDatabase /> Statistics
                </Card.Header>
                <Card.Body>
                  <ListGroup variant="flush">
                    <ListGroup.Item className="d-flex justify-content-between">
                      <span><FaDatabase /> Total Chunks</span>
                      <strong>{formatNumber(processResult.statistics.total_chunks)}</strong>
                    </ListGroup.Item>
                    <ListGroup.Item className="d-flex justify-content-between">
                      <span><FaUsers /> Total Users</span>
                      <strong>{formatNumber(processResult.statistics.total_users)}</strong>
                    </ListGroup.Item>
                    {processResult.statistics.categories_included && (
                      <ListGroup.Item>
                        <div>Categories Included:</div>
                        <div className="mt-2">
                          {processResult.statistics.categories_included.map(cat => (
                            <Badge key={cat} bg="info" className="me-1">{cat}</Badge>
                          ))}
                        </div>
                      </ListGroup.Item>
                    )}
                    {processResult.statistics.processing_time_seconds && (
                      <ListGroup.Item className="d-flex justify-content-between">
                        <span><FaClock /> Processing Time</span>
                        <strong>{formatTime(processResult.statistics.processing_time_seconds)}</strong>
                      </ListGroup.Item>
                    )}
                  </ListGroup>
                </Card.Body>
              </Card>
            )}

            {/* Data Split Distribution */}
            {processResult.output_files && (
              <Card className="mt-3">
                <Card.Header className="bg-light">
                  Data Split Distribution
                </Card.Header>
                <Card.Body>
                  {(() => {
                    const total = Object.values(processResult.output_files)
                      .reduce((sum, file) => sum + (file.num_chunks || 0), 0);
                    
                    return Object.entries(processResult.output_files).map(([split, fileInfo]) => {
                      const percentage = total > 0 ? Math.round((fileInfo.num_chunks / total) * 100) : 0;
                      const variantMap = {
                        train: 'primary',
                        val: 'warning',
                        test: 'success'
                      };
                      
                      return (
                        <div key={split} className="mb-2">
                          <div className="d-flex justify-content-between mb-1">
                            <small>{split.toUpperCase()}</small>
                            <small>{percentage}%</small>
                          </div>
                          <ProgressBar 
                            now={percentage} 
                            variant={variantMap[split] || 'info'}
                          />
                        </div>
                      );
                    });
                  })()}
                </Card.Body>
              </Card>
            )}
          </>
        ) : (
          <Alert variant="secondary">
            <FaClock /> Ready to transform
            <hr />
            <small>Select batches and click "Transform to JSONL" to begin</small>
          </Alert>
        )}
      </Card.Body>
    </Card>
  );
};

export default ProcessingStatus;