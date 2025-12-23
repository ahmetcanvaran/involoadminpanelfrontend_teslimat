import React, { useState } from 'react';
import { Card, Row, Col, Button, Spinner, Alert, Accordion, ListGroup, Badge } from 'react-bootstrap';
import { datasetAPI } from '../../../services/api';

const LabelMappingsTab = ({ categoryStats, labelMappings, setLabelMappings, setMessage }) => {
  const [generating, setGenerating] = useState(false);

  const handleGenerateLabelMappings = async () => {
    try {
      setGenerating(true);
      const response = await datasetAPI.generateLabelMappings();
      if (response.success) {
        setLabelMappings(response.labels);
        setMessage({ type: 'success', text: 'Label mappings generated successfully!' });
      }
    } catch (err) {
      console.error('Error generating label mappings:', err);
      setMessage({ type: 'danger', text: 'Failed to generate label mappings' });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <Card className="mb-3">
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <h5 className="mb-0">Category & Label Management</h5>
          <Button 
            variant="primary"
            onClick={handleGenerateLabelMappings}
            disabled={generating}
          >
            {generating ? (
              <>
                <Spinner size="sm" className="me-2" />
                Generating...
              </>
            ) : (
              <>
                <i className="bi bi-arrow-clockwise me-2"></i>
                Generate Label Mappings
              </>
            )}
          </Button>
        </div>
      </Card.Header>
      <Card.Body>
        {categoryStats && (
          <Row className="mb-4">
            <Col md={4}>
              <Card className="text-center">
                <Card.Body>
                  <h3>{categoryStats.statistics.total_categories}</h3>
                  <p className="text-muted mb-0">Total Categories</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="text-center">
                <Card.Body>
                  <h3>{categoryStats.statistics.total_subcategories}</h3>
                  <p className="text-muted mb-0">Total Subcategories</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="text-center">
                <Card.Body>
                  <h3>{categoryStats.statistics.average_subcategories_per_category}</h3>
                  <p className="text-muted mb-0">Avg Subcategories</p>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        )}

        {labelMappings && (
          <Alert variant="info">
            <i className="bi bi-info-circle me-2"></i>
            Label mappings generated at: {new Date(labelMappings.created_at).toLocaleString()}
          </Alert>
        )}

        <Accordion>
          {categoryStats && Object.entries(categoryStats.categories).map(([category, subcats], idx) => (
            <Accordion.Item eventKey={idx.toString()} key={category}>
              <Accordion.Header>
                <div className="d-flex justify-content-between w-100 me-3">
                  <span>{category}</span>
                  <Badge bg="secondary">{subcats.length} subcategories</Badge>
                </div>
              </Accordion.Header>
              <Accordion.Body>
                <ListGroup variant="flush">
                  {subcats.map((subcat, subIdx) => {
                    const categoryId = labelMappings?.categories?.by_name[category]?.id;
                    const subcategoryId = labelMappings?.subcategories?.global?.by_name[category]?.[subcat];
                    
                    return (
                      <ListGroup.Item key={subIdx} className="d-flex justify-content-between">
                        <span>{subcat}</span>
                        {labelMappings && (
                          <div>
                            <Badge bg="light" text="dark" className="me-2">
                              Cat ID: {categoryId !== undefined ? categoryId : 'N/A'}
                            </Badge>
                            <Badge bg="light" text="dark">
                              Subcat ID: {subcategoryId !== undefined ? subcategoryId : 'N/A'}
                            </Badge>
                          </div>
                        )}
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>
              </Accordion.Body>
            </Accordion.Item>
          ))}
        </Accordion>
      </Card.Body>
    </Card>
  );
};

export default LabelMappingsTab;