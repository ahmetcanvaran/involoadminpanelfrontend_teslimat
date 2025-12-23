import React from 'react';
import { Table, Badge, Form, Row, Col, Card, Alert } from 'react-bootstrap';

const TopWordsTab = ({ data, filters, onFilterChange }) => {
  const getFilteredData = () => {
    if (!data) return [];
    
    let words = [];
    
    Object.entries(data).forEach(([word, count]) => {
      if (count >= filters.minFrequency) {
        words.push({ text: word, frequency: count });
      }
    });
    
    if (filters.searchTerm) {
      words = words.filter(item => 
        item.text.toLowerCase().includes(filters.searchTerm.toLowerCase())
      );
    }
    
    words.sort((a, b) => {
      switch (filters.sortBy) {
        case 'frequency':
          return b.frequency - a.frequency;
        case 'alphabetical':
          return a.text.localeCompare(b.text);
        default:
          return 0;
      }
    });
    
    return words;
  };

  const filteredData = getFilteredData();

  return (
    <div>
      <Card className="mb-3 border-0">
        <Card.Body className="pb-2">
          <Row>
            <Col md={4}>
              <Form.Group>
                <Form.Label className="small text-muted">Search Words</Form.Label>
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
                <th>Word</th>
                <th style={{ width: '120px' }}>Frequency</th>
                <th style={{ width: '100px' }}>Percentage</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.slice(0, 500).map((item, index) => {
                const totalFrequency = filteredData.reduce((sum, w) => sum + w.frequency, 0);
                const percentage = ((item.frequency / totalFrequency) * 100).toFixed(2);
                
                return (
                  <tr key={index}>
                    <td className="text-muted">{index + 1}</td>
                    <td className="fw-medium">{item.text}</td>
                    <td>
                      <Badge bg="primary" className="w-100">
                        {item.frequency.toLocaleString()}
                      </Badge>
                    </td>
                    <td className="text-muted small">
                      {percentage}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          {filteredData.length > 500 && (
            <Alert variant="info" className="text-center">
              Showing top 500 words out of {filteredData.length} total
            </Alert>
          )}
        </div>
      ) : (
        <Alert variant="info" className="text-center">
          <i className="bi bi-search fs-1 d-block mb-2"></i>
          No words found matching your filters
        </Alert>
      )}
    </div>
  );
};

export default TopWordsTab;