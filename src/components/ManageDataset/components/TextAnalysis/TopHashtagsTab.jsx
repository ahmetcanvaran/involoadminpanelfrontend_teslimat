import React from 'react';
import { Table, Badge, Form, Row, Col, Card, Alert, Button } from 'react-bootstrap';

const TopHashtagsTab = ({ data, filters, onFilterChange }) => {
  const getFilteredData = () => {
    if (!data) return [];
    
    let hashtags = [];
    
    Object.entries(data).forEach(([hashtag, count]) => {
      if (count >= filters.minFrequency) {
        hashtags.push({ text: hashtag, frequency: count });
      }
    });
    
    if (filters.searchTerm) {
      hashtags = hashtags.filter(item => 
        item.text.toLowerCase().includes(filters.searchTerm.toLowerCase())
      );
    }
    
    hashtags.sort((a, b) => {
      switch (filters.sortBy) {
        case 'frequency':
          return b.frequency - a.frequency;
        case 'alphabetical':
          return a.text.localeCompare(b.text);
        default:
          return 0;
      }
    });
    
    return hashtags;
  };

  const getInstagramUrl = (hashtag) => {
    const cleanHashtag = hashtag.replace('#', '');
    return `https://www.instagram.com/explore/tags/${cleanHashtag}/`;
  };

  const filteredData = getFilteredData();

  return (
    <div>
      <Card className="mb-3 border-0">
        <Card.Body className="pb-2">
          <Row>
            <Col md={4}>
              <Form.Group>
                <Form.Label className="small text-muted">Search Hashtags</Form.Label>
                <Form.Control
                  size="sm"
                  placeholder="Search..."
                  value={filters.searchTerm}
                  onChange={(e) => onFilterChange('searchTerm', e.target.value)}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label className="small text-muted">Sort By</Form.Label>
                <Form.Select
                  size="sm"
                  value={filters.sortBy}
                  onChange={(e) => onFilterChange('sortBy', e.target.value)}
                >
                  <option value="frequency">Frequency (High to Low)</option>
                  <option value="alphabetical">Alphabetical</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label className="small text-muted">
                  Min Frequency: {filters.minFrequency}
                </Form.Label>
                <Form.Range
                  min="1"
                  max="100"
                  value={filters.minFrequency}
                  onChange={(e) => onFilterChange('minFrequency', parseInt(e.target.value))}
                />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {filteredData.length > 0 ? (
        <div style={{ maxHeight: '500px', overflowY: 'auto' }}>
          <Table responsive striped bordered hover size="sm">
            <thead style={{ position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 10 }}>
              <tr>
                <th style={{ width: '50px' }}>#</th>
                <th>Hashtag</th>
                <th style={{ width: '120px' }}>Frequency</th>
                <th style={{ width: '100px' }}>Percentage</th>
                <th style={{ width: '100px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.slice(0, 500).map((item, index) => {
                const totalFrequency = filteredData.reduce((sum, h) => sum + h.frequency, 0);
                const percentage = ((item.frequency / totalFrequency) * 100).toFixed(2);
                
                return (
                  <tr key={index}>
                    <td className="text-muted">{index + 1}</td>
                    <td>
                      <a 
                        href={getInstagramUrl(item.text)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-decoration-none"
                      >
                        <span className="text-primary">
                          {item.text.startsWith('#') ? item.text : `#${item.text}`}
                        </span>
                      </a>
                    </td>
                    <td>
                      <Badge bg="info" className="w-100">
                        {item.frequency.toLocaleString()}
                      </Badge>
                    </td>
                    <td className="text-muted small">
                      {percentage}%
                    </td>
                    <td>
                      <Button
                        size="sm"
                        variant="outline-primary"
                        onClick={() => window.open(getInstagramUrl(item.text), '_blank')}
                        title="View on Instagram"
                      >
                        <i className="bi bi-instagram"></i>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          {filteredData.length > 500 && (
            <Alert variant="info" className="text-center">
              Showing top 500 hashtags out of {filteredData.length} total
            </Alert>
          )}
        </div>
      ) : (
        <Alert variant="info" className="text-center">
          <i className="bi bi-hash fs-1 d-block mb-2"></i>
          No hashtags found matching your filters
        </Alert>
      )}
    </div>
  );
};

export default TopHashtagsTab;