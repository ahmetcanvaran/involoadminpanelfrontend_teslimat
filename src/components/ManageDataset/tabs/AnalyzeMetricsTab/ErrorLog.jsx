import React, { useState } from 'react';
import { Card, Table, Badge, Button, Form, Alert } from 'react-bootstrap';
import { FaExclamationTriangle, FaDownload, FaFilter, FaUser } from 'react-icons/fa';

const ErrorLog = ({ errors }) => {
  const [filter, setFilter] = useState('');
  const [showFullErrors, setShowFullErrors] = useState(false);

  if (!errors || errors.length === 0) {
    return (
      <Card>
        <Card.Body className="text-center py-5">
          <FaExclamationTriangle size={48} className="text-muted mb-3" />
          <h5>No Errors</h5>
          <p className="text-muted">The analysis completed without any errors</p>
        </Card.Body>
      </Card>
    );
  }

  const filteredErrors = filter
    ? errors.filter(error => 
        error.user?.toLowerCase().includes(filter.toLowerCase()) ||
        error.error?.toLowerCase().includes(filter.toLowerCase())
      )
    : errors;

  const exportErrors = () => {
    const errorData = errors.map(err => ({
      user: err.user,
      error: err.error,
      timestamp: err.timestamp
    }));
    
    const dataStr = JSON.stringify(errorData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `analysis_errors_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const getErrorType = (errorMessage) => {
    if (!errorMessage) return 'Unknown';
    
    if (errorMessage.includes('No profile data')) return 'Missing Data';
    if (errorMessage.includes('Division by zero')) return 'Calculation Error';
    if (errorMessage.includes('timeout') || errorMessage.includes('Timeout')) return 'Timeout';
    if (errorMessage.includes('connection') || errorMessage.includes('Connection')) return 'Connection';
    if (errorMessage.includes('permission') || errorMessage.includes('Permission')) return 'Permission';
    
    return 'Processing Error';
  };

  const getErrorTypeVariant = (type) => {
    switch (type) {
      case 'Missing Data': return 'warning';
      case 'Calculation Error': return 'danger';
      case 'Timeout': return 'info';
      case 'Connection': return 'secondary';
      case 'Permission': return 'dark';
      default: return 'danger';
    }
  };

  // Group errors by type for summary
  const errorSummary = errors.reduce((acc, error) => {
    const type = getErrorType(error.error);
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  return (
    <div>
      {/* Error Summary */}
      <Card className="mb-4">
        <Card.Header>
          <h5 className="mb-0">Error Summary</h5>
        </Card.Header>
        <Card.Body>
          <div className="d-flex flex-wrap gap-2">
            {Object.entries(errorSummary).map(([type, count]) => (
              <Badge 
                key={type} 
                bg={getErrorTypeVariant(type)} 
                className="p-2"
              >
                {type}: {count}
              </Badge>
            ))}
          </div>
          <Alert variant="info" className="mt-3 mb-0">
            <strong>{errors.length}</strong> total errors encountered during analysis
          </Alert>
        </Card.Body>
      </Card>

      {/* Error List */}
      <Card>
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Error Details</h5>
            <div className="d-flex gap-2">
              <Form.Check
                type="switch"
                id="show-full-errors"
                label="Show Full"
                checked={showFullErrors}
                onChange={(e) => setShowFullErrors(e.target.checked)}
              />
              <Button 
                variant="outline-success" 
                size="sm"
                onClick={exportErrors}
              >
                <FaDownload className="me-2" />
                Export
              </Button>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          {/* Filter Input */}
          <Form.Group className="mb-3">
            <Form.Control
              type="text"
              placeholder="Filter errors by user or message..."
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="mb-3"
            />
          </Form.Group>

          {/* Error Table */}
          <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
            <Table responsive striped bordered hover size="sm">
              <thead style={{ position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 10 }}>
                <tr>
                  <th style={{ width: '30px' }}>#</th>
                  <th style={{ width: '200px' }}>User</th>
                  <th>Error</th>
                  <th style={{ width: '120px' }}>Type</th>
                  <th style={{ width: '180px' }}>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {filteredErrors.map((error, idx) => {
                  const errorType = getErrorType(error.error);
                  const timestamp = error.timestamp 
                    ? new Date(error.timestamp).toLocaleString()
                    : 'N/A';
                  
                  return (
                    <tr key={idx}>
                      <td>{idx + 1}</td>
                      <td>
                        <div className="d-flex align-items-center">
                          <FaUser className="me-2 text-muted" size={12} />
                          <span className="text-truncate" style={{ maxWidth: '150px' }}>
                            {error.user || 'Unknown'}
                          </span>
                        </div>
                      </td>
                      <td>
                        <div 
                          className={showFullErrors ? '' : 'text-truncate'} 
                          style={showFullErrors ? {} : { maxWidth: '400px' }}
                          title={error.error}
                        >
                          {error.error || 'No error message'}
                        </div>
                      </td>
                      <td>
                        <Badge bg={getErrorTypeVariant(errorType)}>
                          {errorType}
                        </Badge>
                      </td>
                      <td>
                        <small>{timestamp}</small>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>

          {filteredErrors.length === 0 && filter && (
            <Alert variant="info" className="mt-3">
              No errors match your filter criteria
            </Alert>
          )}
        </Card.Body>
      </Card>
    </div>
  );
};

export default ErrorLog;