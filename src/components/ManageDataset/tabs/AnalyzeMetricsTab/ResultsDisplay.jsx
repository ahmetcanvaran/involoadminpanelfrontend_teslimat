import React, { useState } from 'react';
import { Container, Row, Col, Card, Tabs, Tab, Alert, Button, Badge } from 'react-bootstrap';
import CategoryMetrics from './CategoryMetrics';
import ErrorLog from './ErrorLog';
import { FaSync, FaDownload, FaChartBar, FaExclamationTriangle } from 'react-icons/fa';

const ResultsDisplay = ({ analysisResults, errors, onRefresh }) => {
  const [activeTab, setActiveTab] = useState('overview');

  if (!analysisResults) {
    return (
      <Card>
        <Card.Body className="text-center py-5">
          <h5>No Results Available</h5>
          <p className="text-muted">Run an analysis to see results here</p>
          <Button variant="outline-primary" onClick={onRefresh}>
            <FaSync className="me-2" />
            Check for Results
          </Button>
        </Card.Body>
      </Card>
    );
  }

  const getCategoryTabs = () => {
    if (!analysisResults.category_results) return null;
    
    return Object.keys(analysisResults.category_results).map(category => (
      <Tab 
        key={category} 
        eventKey={category} 
        title={
          <span>
            {category}
            <Badge bg="secondary" className="ms-2">
              {analysisResults.category_results[category].total_users || 0}
            </Badge>
          </span>
        }
      >
        <CategoryMetrics 
          category={category}
          metrics={analysisResults.category_results[category]}
        />
      </Tab>
    ));
  };

  const getOverviewStats = () => {
    if (!analysisResults.category_results) return { users: 0, categories: 0, errors: 0 };
    
    const categories = Object.keys(analysisResults.category_results);
    const totalUsers = analysisResults.total_users_analyzed || 0;
    const errorCount = errors?.length || 0;
    
    return {
      users: totalUsers,
      categories: categories.length,
      errors: errorCount
    };
  };

  const stats = getOverviewStats();

  const exportResults = () => {
    const dataStr = JSON.stringify(analysisResults, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `metrics_analysis_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  return (
    <Container fluid>
      {/* Header */}
      <Row className="mb-4">
        <Col>
          <Card>
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center">
                <div>
                  <h4 className="mb-2">
                    <FaChartBar className="me-2" />
                    Analysis Results
                  </h4>
                  <p className="text-muted mb-0">
                    Analyzed {stats.users} users across {stats.categories} categories
                    {stats.errors > 0 && (
                      <Badge bg="warning" className="ms-2">
                        {stats.errors} errors
                      </Badge>
                    )}
                  </p>
                </div>
                <div>
                  <Button 
                    variant="outline-primary" 
                    size="sm" 
                    onClick={onRefresh}
                    className="me-2"
                  >
                    <FaSync className="me-2" />
                    Refresh
                  </Button>
                  <Button 
                    variant="outline-success" 
                    size="sm"
                    onClick={exportResults}
                  >
                    <FaDownload className="me-2" />
                    Export JSON
                  </Button>
                </div>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Results Tabs */}
      <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-3">
        <Tab eventKey="overview" title="Overview">
          <Row>
            {/* Summary Cards */}
            <Col md={3} className="mb-4">
              <Card bg="primary" text="white">
                <Card.Body>
                  <h3>{stats.users}</h3>
                  <p className="mb-0">Total Users Analyzed</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3} className="mb-4">
              <Card bg="info" text="white">
                <Card.Body>
                  <h3>{stats.categories}</h3>
                  <p className="mb-0">Categories</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3} className="mb-4">
              <Card bg={stats.errors > 0 ? 'warning' : 'success'} text="white">
                <Card.Body>
                  <h3>{stats.errors}</h3>
                  <p className="mb-0">Errors</p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3} className="mb-4">
              <Card bg="secondary" text="white">
                <Card.Body>
                  <h3>{analysisResults.analysis_completed ? 'Yes' : 'No'}</h3>
                  <p className="mb-0">Completed</p>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Category Summary */}
          <Card>
            <Card.Header>
              <h5>Category Summary</h5>
            </Card.Header>
            <Card.Body>
              <Row>
                {analysisResults.category_results && 
                  Object.entries(analysisResults.category_results).map(([category, data]) => (
                    <Col md={6} lg={3} key={category} className="mb-3">
                      <Card>
                        <Card.Body>
                          <h6>{category}</h6>
                          <ul className="list-unstyled mb-0">
                            <li>Users: <strong>{data.total_users || 0}</strong></li>
                            <li>Avg Followers: <strong>{Math.round(data.avg_follower_count || 0).toLocaleString()}</strong></li>
                            <li>Avg Engagement: <strong>{Math.round(data.avg_engagement || 0).toLocaleString()}</strong></li>
                            <li>Content: <strong>{data.content_type_counts?.FEED || 0} Feed, {data.content_type_counts?.REELS || 0} Reels</strong></li>
                          </ul>
                        </Card.Body>
                      </Card>
                    </Col>
                  ))
                }
              </Row>
            </Card.Body>
          </Card>
        </Tab>

        {/* Category-specific tabs */}
        {getCategoryTabs()}

        {/* Errors tab */}
        {errors && errors.length > 0 && (
          <Tab 
            eventKey="errors" 
            title={
              <span>
                <FaExclamationTriangle className="me-2" />
                Errors
                <Badge bg="danger" className="ms-2">{errors.length}</Badge>
              </span>
            }
          >
            <ErrorLog errors={errors} />
          </Tab>
        )}
      </Tabs>

      {/* Status Alert */}
      {analysisResults.status === 'error' && (
        <Alert variant="warning">
          <FaExclamationTriangle className="me-2" />
          Analysis completed with errors. Some users may not have been processed successfully.
        </Alert>
      )}
    </Container>
  );
};

export default ResultsDisplay;