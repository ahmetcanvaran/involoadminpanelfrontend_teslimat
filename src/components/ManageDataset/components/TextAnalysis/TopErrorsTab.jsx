import React from 'react';
import { Table, Badge, Alert, Card } from 'react-bootstrap';

const TopErrorsTab = ({ errors, totalErrors }) => {
  if (!errors || errors.length === 0) {
    return (
      <Alert variant="success">
        <i className="bi bi-check-circle me-2"></i>
        No errors occurred during the analysis. All users were processed successfully.
      </Alert>
    );
  }

  // Group errors by type/category if they have patterns
  const groupedErrors = {};
  const errorPatterns = {
    'User data not found': [],
    'Failed to analyze': [],
    'Timeout': [],
    'Other': []
  };

  errors.forEach(error => {
    let categorized = false;
    for (const pattern in errorPatterns) {
      if (pattern !== 'Other' && error.toLowerCase().includes(pattern.toLowerCase())) {
        errorPatterns[pattern].push(error);
        categorized = true;
        break;
      }
    }
    if (!categorized) {
      errorPatterns['Other'].push(error);
    }
  });

  return (
    <div>
      <Card className="mb-3 border-0">
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h6 className="mb-0">
              <i className="bi bi-exclamation-triangle text-warning me-2"></i>
              Analysis Errors Summary
            </h6>
            <Badge bg="danger">
              {totalErrors || errors.length} Total Errors
            </Badge>
          </div>
          
          {Object.entries(errorPatterns).map(([category, categoryErrors]) => {
            if (categoryErrors.length === 0) return null;
            
            return (
              <div key={category} className="mb-4">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <h6 className="text-muted small">
                    {category}
                  </h6>
                  <Badge bg="secondary" pill>
                    {categoryErrors.length}
                  </Badge>
                </div>
                
                <Table responsive hover size="sm" className="border">
                  <thead className="bg-light">
                    <tr>
                      <th style={{ width: '50px' }}>#</th>
                      <th>Error Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryErrors.slice(0, 100).map((error, index) => (
                      <tr key={index}>
                        <td className="text-muted">{index + 1}</td>
                        <td>
                          <code className="text-danger small">{error}</code>
                        </td>
                      </tr>
                    ))}
                    {categoryErrors.length > 100 && (
                      <tr>
                        <td colSpan="2" className="text-center text-muted">
                          <small>... and {categoryErrors.length - 100} more errors</small>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </Table>
              </div>
            );
          })}
        </Card.Body>
      </Card>

      <Alert variant="info">
        <i className="bi bi-info-circle me-2"></i>
        <strong>Note:</strong> These errors occurred during the analysis process. 
        Users with errors were skipped and the analysis continued with the remaining users.
      </Alert>
    </div>
  );
};

export default TopErrorsTab;