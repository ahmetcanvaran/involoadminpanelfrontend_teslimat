// src/components/PendingCategoryCounts.jsx
import React, { useState } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Badge, 
  ProgressBar, 
  Accordion,
  Alert,
  Spinner
} from 'react-bootstrap';

const PendingCategoryCounts = ({ categoryCounts, labelerInfo, loading, error }) => {
  const [expandedCategories, setExpandedCategories] = useState([]);

  if (loading) {
    return (
      <Card className="mb-4">
        <Card.Body className="text-center py-4">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 mb-0">Loading category statistics...</p>
        </Card.Body>
      </Card>
    );
  }

  if (error) {
    return (
      <Alert variant="danger" className="mb-4">
        <i className="bi bi-exclamation-triangle me-2"></i>
        Failed to load category statistics
      </Alert>
    );
  }

  if (!categoryCounts || Object.keys(categoryCounts).length === 0) {
    return (
      <Card className="mb-4">
        <Card.Body className="text-center py-4">
          <i className="bi bi-inbox text-muted" style={{ fontSize: '3rem' }}></i>
          <p className="mt-2 mb-0 text-muted">No pending URLs to categorize</p>
        </Card.Body>
      </Card>
    );
  }

  // Calculate total pending across all categories
  const totalPending = Object.values(categoryCounts).reduce(
    (sum, category) => sum + category.number_of_accounts, 
    0
  );

  // Sort categories by number of accounts (descending)
  const sortedCategories = Object.entries(categoryCounts).sort(
    ([, a], [, b]) => b.number_of_accounts - a.number_of_accounts
  );

  // Color palette for categories Light will be deleted
  const categoryColors = [
    'primary', 'success', 'info', 'warning', 'danger', 
    'secondary', 'dark', 'light'
  ];

  const getCategoryColor = (index) => {
    return categoryColors[index % categoryColors.length];
  };

  const toggleCategory = (category) => {
    if (expandedCategories.includes(category)) {
      setExpandedCategories(expandedCategories.filter(c => c !== category));
    } else {
      setExpandedCategories([...expandedCategories, category]);
    }
  };

  return (
    <Card className="mb-4">
      <Card.Header className="bg-light">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <h5 className="mb-0">
              <i className="bi bi-diagram-3 me-2"></i>
              Pending URLs by Category
            </h5>
            {labelerInfo && (
              <small className="text-muted">
                Labeler: <strong>{labelerInfo.full_name || labelerInfo.username}</strong>
              </small>
            )}
          </div>
          <Badge bg="primary" className="fs-6">
            Total: {totalPending}
          </Badge>
        </div>
      </Card.Header>
      <Card.Body>
        <Row>
          {sortedCategories.map(([categoryName, categoryData], index) => {
            const color = getCategoryColor(index);
            const percentage = (categoryData.number_of_accounts / totalPending) * 100;
            const isExpanded = expandedCategories.includes(categoryName);
            
            // Sort subcategories by count
            const sortedSubcategories = Object.entries(categoryData.subcategories || {}).sort(
              ([, a], [, b]) => b - a
            );

            return (
              <Col lg={6} key={categoryName} className="mb-3">
                <Card 
                  className={`h-100 border-${color} border-2 category-count-card`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => toggleCategory(categoryName)}
                >
                  <Card.Body>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <h6 className={`text-${color} mb-0`}>
                        {categoryName}
                      </h6>
                      <div className="text-end">
                        <Badge bg={color} className="fs-6">
                          {categoryData.number_of_accounts}
                        </Badge>
                        <small className="text-muted d-block">
                          {percentage.toFixed(1)}%
                        </small>
                      </div>
                    </div>
                    
                    <ProgressBar 
                      now={percentage} 
                      variant={color} 
                      style={{ height: '8px' }}
                      className="mb-3"
                    />

                    {/* Subcategories */}
                    {sortedSubcategories.length > 0 && (
                      <div className={`subcategories-section ${isExpanded ? 'expanded' : 'collapsed'}`}>
                        <div className="d-flex align-items-center mb-2">
                          <small className="text-muted">
                            {sortedSubcategories.length} subcategories
                          </small>
                          <i className={`bi bi-chevron-${isExpanded ? 'up' : 'down'} ms-auto text-muted`}></i>
                        </div>
                        
                        {isExpanded && (
                          <div className="subcategory-list">
                            {sortedSubcategories.map(([subcategory, count]) => {
                              const subPercentage = (count / categoryData.number_of_accounts) * 100;
                              return (
                                <div key={subcategory} className="mb-2">
                                  <div className="d-flex justify-content-between align-items-center">
                                    <small className="text-truncate" style={{ maxWidth: '70%' }}>
                                      {subcategory}
                                    </small>
                                    <Badge bg="light" text="dark" className="ms-2">
                                      {count}
                                    </Badge>
                                  </div>
                                  <ProgressBar 
                                    now={subPercentage} 
                                    variant={color} 
                                    style={{ height: '4px' }}
                                    className="mt-1 opacity-50"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            );
          })}
        </Row>

        {/* Summary Stats */}
        <Row className="mt-4">
          <Col>
            <Card className="bg-light">
              <Card.Body className="py-2">
                <Row className="text-center">
                  <Col md={4}>
                    <small className="text-muted">Categories</small>
                    <h5 className="mb-0">{sortedCategories.length}</h5>
                  </Col>
                  <Col md={4}>
                    <small className="text-muted">Total Subcategories</small>
                    <h5 className="mb-0">
                      {sortedCategories.reduce((sum, [, data]) => 
                        sum + Object.keys(data.subcategories || {}).length, 0
                      )}
                    </h5>
                  </Col>
                  <Col md={4}>
                    <small className="text-muted">Avg per Category</small>
                    <h5 className="mb-0">
                      {(totalPending / sortedCategories.length).toFixed(1)}
                    </h5>
                  </Col>
                </Row>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
};

export default PendingCategoryCounts;