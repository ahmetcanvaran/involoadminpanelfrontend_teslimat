import React from 'react';
import { Table, Badge, Form, Row, Col, Card, Alert } from 'react-bootstrap';

const TopEmojisTab = ({ data, filters, onFilterChange }) => {
  const getFilteredData = () => {
    if (!data) return [];
    
    let emojis = [];
    
    Object.entries(data).forEach(([emoji, count]) => {
      if (count >= filters.minFrequency) {
        emojis.push({ text: emoji, frequency: count });
      }
    });
    
    if (filters.searchTerm) {
      emojis = emojis.filter(item => 
        item.text.includes(filters.searchTerm)
      );
    }
    
    emojis.sort((a, b) => {
      switch (filters.sortBy) {
        case 'frequency':
          return b.frequency - a.frequency;
        case 'alphabetical':
          return a.text.localeCompare(b.text);
        default:
          return 0;
      }
    });
    
    return emojis;
  };

  const getEmojiName = (emoji) => {
    const emojiNames = {
      '❤️': 'Red Heart',
      '😍': 'Heart Eyes',
      '😊': 'Smiling Face',
      '🔥': 'Fire',
      '💯': '100',
      '👍': 'Thumbs Up',
      '😂': 'Laughing',
      '🎉': 'Party',
      '✨': 'Sparkles',
      '💪': 'Muscle',
      '🙏': 'Praying Hands',
      '👏': 'Clapping',
      '😎': 'Cool',
      '🤩': 'Star Struck',
      '🥰': 'Smiling with Hearts',
      '💕': 'Two Hearts',
      '💖': 'Sparkling Heart',
      '💗': 'Growing Heart',
      '👀': 'Eyes',
      '🌟': 'Star'
    };
    
    return emojiNames[emoji] || 'Emoji';
  };

  const filteredData = getFilteredData();

  return (
    <div>
      <Card className="mb-3 border-0">
        <Card.Body className="pb-2">
          <Row>
            <Col md={4}>
              <Form.Group>
                <Form.Label className="small text-muted">Search Emojis</Form.Label>
                <Form.Control
                  size="sm"
                  placeholder="Enter emoji..."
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
                <th style={{ width: '80px' }}>Emoji</th>
                <th>Description</th>
                <th style={{ width: '120px' }}>Frequency</th>
                <th style={{ width: '100px' }}>Percentage</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.slice(0, 500).map((item, index) => {
                const totalFrequency = filteredData.reduce((sum, e) => sum + e.frequency, 0);
                const percentage = ((item.frequency / totalFrequency) * 100).toFixed(2);
                
                return (
                  <tr key={index}>
                    <td className="text-muted">{index + 1}</td>
                    <td className="text-center" style={{ fontSize: '1.5rem' }}>
                      {item.text}
                    </td>
                    <td className="text-muted small">
                      {getEmojiName(item.text)}
                    </td>
                    <td>
                      <Badge bg="warning" text="dark" className="w-100">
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
              Showing top 500 emojis out of {filteredData.length} total
            </Alert>
          )}
        </div>
      ) : (
        <Alert variant="info" className="text-center">
          <span className="fs-1 d-block mb-2">😊</span>
          No emojis found matching your filters
        </Alert>
      )}
    </div>
  );
};

export default TopEmojisTab;