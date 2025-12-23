import React, { useState } from 'react';
import { Card, Table, Badge, Alert, Nav, Tab, Button } from 'react-bootstrap';
import { FaExclamationTriangle, FaChevronDown, FaChevronUp } from 'react-icons/fa';

const CombinedErrorLog = ({ textErrors, metricsErrors }) => {
  const [expandedRows, setExpandedRows] = useState({});
  const [activeTab, setActiveTab] = useState('all');

  const toggleRowExpansion = (index) => {
    setExpandedRows(prev => ({
      ...prev,
      [index]: !prev[index]
    }));
  };

  const formatError = (error, type) => {
    if (type === 'text') {
      return {
        username: error.username || 'Unknown',
        category: error.category || 'N/A',
        errorType: error.error_type || 'Unknown Error',
        message: error.message || error.error || 'No error message',
        timestamp: error.timestamp || null,
        source: 'Text Analysis'
      };
    } else {
      // Metrics errors have format: {user: "ig_url", error: "message", timestamp: "ISO date"}
      return {
        username: error.user ? error.user.replace('https://instagram.com/', '@') : 'Unknown',
        category: 'N/A', // Category not provided in metrics errors
        errorType: 'Analysis Error',
        message: error.error || error.message || 'No error message',
        timestamp: error.timestamp || null,
        source: 'Metrics Analysis'
      };
    }
  };

  // Combine and format all errors
  const getAllErrors = () => {
    const allErrors = [];
    
    if (textErrors && Array.isArray(textErrors)) {
      textErrors.forEach(error => {
        allErrors.push(formatError(error, 'text'));
      });
    }
    
    if (metricsErrors && Array.isArray(metricsErrors)) {
      metricsErrors.forEach(error => {
        allErrors.push(formatError(error, 'metrics'));
      });
    }
    
    return allErrors;
  };

  const getFilteredErrors = () => {
    const allErrors = getAllErrors();
    
    if (activeTab === 'all') {
      return allErrors;
    } else if (activeTab === 'text') {
      return allErrors.filter(e => e.source === 'Text Analysis');
    } else if (activeTab === 'metrics') {
      return allErrors.filter(e => e.source === 'Metrics Analysis');
    }
    
    return allErrors;
  };

  const filteredErrors = getFilteredErrors();
  const textErrorCount = textErrors?.length || 0;
  const metricsErrorCount = metricsErrors?.length || 0;
  const totalErrorCount = textErrorCount + metricsErrorCount;

  if (totalErrorCount === 0) {
    return (
      <Alert variant="success">
        <FaExclamationTriangle className="me-2" />
        No errors encountered during analysis!
      </Alert>
    );
  }

  return (
    <div>
      {/* Error Summary */}
      <Alert variant="warning" className="mb-3">
        <h6 className="mb-2">Error Summary</h6>
        <div>
          <Badge bg="danger" className="me-2">Total: {totalErrorCount}</Badge>
          <Badge bg="success" className="me-2">Text: {textErrorCount}</Badge>
          <Badge bg="primary" className="me-2">Metrics: {metricsErrorCount}</Badge>
        </div>
      </Alert>

      {/* Tab Navigation */}
      <Tab.Container activeKey={activeTab}>
        <Nav variant="pills" className="mb-3">
          <Nav.Item>
            <Nav.Link 
              eventKey="all"
              onClick={() => setActiveTab('all')}
              className="me-2"
            >
              All Errors
              <Badge bg="secondary" className="ms-2">{totalErrorCount}</Badge>
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link 
              eventKey="text"
              onClick={() => setActiveTab('text')}
              className="me-2"
            >
              Text Analysis
              <Badge bg="success" className="ms-2">{textErrorCount}</Badge>
            </Nav.Link>
          </Nav.Item>
          <Nav.Item>
            <Nav.Link 
              eventKey="metrics"
              onClick={() => setActiveTab('metrics')}
            >
              Metrics Analysis
              <Badge bg="primary" className="ms-2">{metricsErrorCount}</Badge>
            </Nav.Link>
          </Nav.Item>
        </Nav>

        {/* Error Table */}
        <Card>
          <Card.Body>
            {filteredErrors.length > 0 ? (
              <Table responsive hover>
                <thead>
                  <tr>
                    <th>Source</th>
                    <th>Username</th>
                    <th>Category</th>
                    <th>Error Type</th>
                    <th>Message</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredErrors.map((error, index) => (
                    <React.Fragment key={index}>
                      <tr>
                        <td>
                          <Badge 
                            bg={error.source === 'Text Analysis' ? 'success' : 'primary'}
                          >
                            {error.source}
                          </Badge>
                        </td>
                        <td>
                          <strong>{error.username}</strong>
                        </td>
                        <td>{error.category}</td>
                        <td>
                          <Badge bg="danger">{error.errorType}</Badge>
                        </td>
                        <td>
                          {error.message.length > 100 && !expandedRows[index] ? (
                            <>
                              {error.message.substring(0, 100)}...
                            </>
                          ) : (
                            error.message
                          )}
                        </td>
                        <td>
                          {error.message.length > 100 && (
                            <Button
                              variant="link"
                              size="sm"
                              onClick={() => toggleRowExpansion(index)}
                              className="p-0"
                            >
                              {expandedRows[index] ? (
                                <FaChevronUp />
                              ) : (
                                <FaChevronDown />
                              )}
                            </Button>
                          )}
                        </td>
                      </tr>
                      {expandedRows[index] && error.timestamp && (
                        <tr>
                          <td colSpan="6" className="bg-light">
                            <small className="text-muted">
                              Timestamp: {new Date(error.timestamp).toLocaleString()}
                            </small>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </Table>
            ) : (
              <Alert variant="secondary">
                No errors in this category
              </Alert>
            )}
          </Card.Body>
        </Card>
      </Tab.Container>
    </div>
  );
};

export default CombinedErrorLog;