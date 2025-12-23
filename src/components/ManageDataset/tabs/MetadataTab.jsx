import React, { useEffect, useState } from 'react';
import { 
  Row, Col, Card, ListGroup, Spinner, Table, Badge, 
  ProgressBar, Accordion, Button, Form 
} from 'react-bootstrap';

const MetadataTab = ({ metadata, metadataFetched, fetchMetadata }) => {
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!metadataFetched) {
      setLoading(true);
      fetchMetadata().finally(() => setLoading(false));
    }
  }, [metadataFetched, fetchMetadata]);

  // Helper function to parse DD/MM/YYYY HH:MM:ss format
  const parseCustomDate = (dateString) => {
    if (!dateString) return null;
    
    try {
      // Check if it's in DD/MM/YYYY HH:MM:ss format
      const regex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/;
      const match = dateString.match(regex);
      
      if (match) {
        const [, day, month, year, hour, minute, second] = match;
        // Create date object using year, month (0-based), day, hour, minute, second
        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 
                       parseInt(hour), parseInt(minute), parseInt(second));
      }
      
      // Fallback: try parsing as-is
      const fallbackDate = new Date(dateString);
      return isNaN(fallbackDate.getTime()) ? null : fallbackDate;
    } catch (error) {
      console.warn('Date parsing error:', error);
      return null;
    }
  };

  // Helper function to format date for display
  const formatDate = (dateString) => {
    const parsedDate = parseCustomDate(dateString);
    if (!parsedDate) return '-';
    
    try {
      return parsedDate.toLocaleString();
    } catch (error) {
      return '-';
    }
  };

  const calculateCategoryDistribution = () => {
    if (!metadata?.users) return {};
    
    const distribution = {};
    metadata.users.forEach(user => {
      const category = user.category || 'Uncategorized';
      distribution[category] = (distribution[category] || 0) + 1;
    });
    
    return distribution;
  };

  const categoryDistribution = calculateCategoryDistribution();

  const handleExportJSON = () => {
    const dataStr = JSON.stringify(metadata, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `dataset_metadata_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" />
        <p className="mt-2">Loading metadata...</p>
      </div>
    );
  }

  if (!metadata) return null;

  return (
    <>
      <Row className="mb-4">
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Dataset Information</h5>
            </Card.Header>
            <Card.Body>
              <ListGroup variant="flush">
                <ListGroup.Item className="d-flex justify-content-between">
                  <strong>Name:</strong>
                  <span>{metadata?.name || 'N/A'}</span>
                </ListGroup.Item>
                <ListGroup.Item className="d-flex justify-content-between">
                  <strong>Version:</strong>
                  <span>{metadata?.version || 'N/A'}</span>
                </ListGroup.Item>
                <ListGroup.Item className="d-flex justify-content-between">
                  <strong>Created:</strong>
                  <span>{formatDate(metadata?.created_at)}</span>
                </ListGroup.Item>
                <ListGroup.Item className="d-flex justify-content-between">
                  <strong>Last Edited:</strong>
                  <span>{formatDate(metadata?.last_edited)}</span>
                </ListGroup.Item>
                <ListGroup.Item>
                  <strong>Description:</strong>
                  <p className="mb-0 mt-2 text-muted">{metadata?.description || 'No description'}</p>
                </ListGroup.Item>
              </ListGroup>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header>
              <h5 className="mb-0">Dataset Statistics</h5>
            </Card.Header>
            <Card.Body>
              <Row>
                <Col md={6} className="text-center mb-3">
                  <h3>{metadata?.users?.length || 0}</h3>
                  <p className="text-muted mb-0">Total Users</p>
                </Col>
                <Col md={6} className="text-center mb-3">
                  <h3 className="text-success">{metadata?.users?.filter(u => u.downloaded).length || 0}</h3>
                  <p className="text-muted mb-0">Downloaded</p>
                </Col>
                <Col md={6} className="text-center">
                  <h3>{metadata?.batch_ids?.length || 0}</h3>
                  <p className="text-muted mb-0">Total Batches</p>
                </Col>
                <Col md={6} className="text-center">
                  <h3>{metadata?.users_per_batch || 0}</h3>
                  <p className="text-muted mb-0">Users per Batch</p>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      <Card className="mb-4">
        <Card.Header>
          <h5 className="mb-0">Category Distribution</h5>
        </Card.Header>
        <Card.Body>
          <Row>
            {Object.entries(categoryDistribution).map(([category, count]) => {
              const percentage = metadata?.users?.length ? ((count / metadata.users.length) * 100).toFixed(1) : 0;
              return (
                <Col md={6} lg={4} key={category} className="mb-3">
                  <div>
                    <div className="d-flex justify-content-between mb-1">
                      <span>{category}</span>
                      <span>{count} ({percentage}%)</span>
                    </div>
                    <ProgressBar 
                      now={percentage} 
                      variant="info"
                      style={{ height: '10px' }}
                    />
                  </div>
                </Col>
              );
            })}
          </Row>
        </Card.Body>
      </Card>

      {/* Users Table */}
      <Card className="mb-4">
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Dataset Users ({metadata?.users?.length || 0})</h5>
            <div>
              <Form.Control
                type="text"
                placeholder="Search users..."
                size="sm"
                style={{ width: '200px', display: 'inline-block' }}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </Card.Header>
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table responsive striped hover className="mb-0">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Instagram URL</th>
                  <th>Category</th>
                  <th>Subcategory</th>
                  <th>Downloaded</th>
                  <th>Download Date</th>
                  <th>Batch ID</th>
                </tr>
              </thead>
              <tbody>
                {metadata?.users
                  ?.filter(user => 
                    !searchTerm || 
                    user.ig_url?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    user.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    user.subcategory?.toLowerCase().includes(searchTerm.toLowerCase())
                  )
                  .slice(0, 100)
                  .map((user, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>
                        <a href={user.ig_url} target="_blank" rel="noopener noreferrer">
                          {user.ig_url}
                        </a>
                      </td>
                      <td>
                        <Badge bg="info" className="badge-category">
                          {user.category || 'N/A'}
                        </Badge>
                      </td>
                      <td>{user.subcategory || 'N/A'}</td>
                      <td>
                        {user.downloaded ? (
                          <Badge bg="success">Yes</Badge>
                        ) : (
                          <Badge bg="secondary">No</Badge>
                        )}
                      </td>
                      <td>
                        {formatDate(user.downloaded_at)}
                      </td>
                      <td>
                        {user.downloaded_batch_id ? (
                          <code style={{ fontSize: '0.8rem' }}>
                            {user.downloaded_batch_id.substring(0, 8)}...
                          </code>
                        ) : '-'}
                      </td>
                    </tr>
                ))}
              </tbody>
            </Table>
            {metadata?.users?.length > 100 && (
              <div className="text-center py-2 text-muted">
                Showing first 100 users. Use the Users tab to see all users with pagination.
              </div>
            )}
          </div>
        </Card.Body>
      </Card>

      {/* Raw JSON View */}
      <Card>
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Raw Metadata (JSON)</h5>
            <Button 
              variant="outline-primary" 
              size="sm"
              onClick={handleExportJSON}
            >
              <i className="bi bi-download me-2"></i>
              Download JSON
            </Button>
          </div>
        </Card.Header>
        <Card.Body>
          <Accordion>
            <Accordion.Item eventKey="0">
              <Accordion.Header>
                <i className="bi bi-code-slash me-2"></i>
                View Raw JSON Data
              </Accordion.Header>
              <Accordion.Body>
                <pre style={{ 
                  backgroundColor: '#f8f9fa', 
                  padding: '1rem', 
                  borderRadius: '0.25rem',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  fontSize: '0.875rem'
                }}>
                  {JSON.stringify(metadata, null, 2)}
                </pre>
              </Accordion.Body>
            </Accordion.Item>
          </Accordion>
        </Card.Body>
      </Card>
    </>
  );
};

export default MetadataTab;