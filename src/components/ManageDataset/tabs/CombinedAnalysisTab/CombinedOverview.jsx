import React from 'react';
import { Row, Col, Card, Table, Badge, Alert, Spinner } from 'react-bootstrap';
import { FaChartBar, FaUsers, FaExclamationTriangle, FaCheckCircle } from 'react-icons/fa';

const CombinedOverview = ({ textResults, metricsResults, textErrors, metricsErrors, categories, loadingTextResults, loadingMetricsResults }) => {
  const formatNumber = (num) => {
    if (!num) return '0';
    return num.toLocaleString();
  };

  const textUsersAnalyzed = textResults?.total_users_analyzed || 0;
  const metricsUsersAnalyzed = metricsResults?.total_users_analyzed || 0;
  const textErrorCount = textErrors?.length || 0;
  const metricsErrorCount = metricsErrors?.length || 0;

  return (
    <div>
      {/* Summary Cards */}
      <Row className="mb-4">
        <Col md={3}>
          <Card bg="success" text="white">
            <Card.Body>
              <h4>{textUsersAnalyzed}</h4>
              <p className="mb-0">Text Analysis Users</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card bg="primary" text="white">
            <Card.Body>
              <h4>{metricsUsersAnalyzed}</h4>
              <p className="mb-0">Metrics Analysis Users</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card bg="info" text="white">
            <Card.Body>
              <h4>{categories.length}</h4>
              <p className="mb-0">Categories</p>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card bg={textErrorCount + metricsErrorCount > 0 ? 'warning' : 'secondary'} text="white">
            <Card.Body>
              <h4>{textErrorCount + metricsErrorCount}</h4>
              <p className="mb-0">Total Errors</p>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Analysis Status */}
      <Row className="mb-4">
        <Col lg={6}>
          <Card>
            <Card.Header className="bg-success text-white">
              <h6 className="mb-0">Text Analysis Summary</h6>
            </Card.Header>
            <Card.Body>
              {loadingTextResults ? (
                <div className="text-center py-4">
                  <Spinner animation="border" variant="success" />
                  <p className="mt-2">Loading text analysis results...</p>
                </div>
              ) : textResults ? (
                <>
                  <Alert variant={textResults.status === 'success' ? 'success' : 'warning'}>
                    <FaCheckCircle className="me-2" />
                    Status: {textResults.status || 'Completed'}
                  </Alert>
                  <Table responsive striped size="sm">
                    <tbody>
                      <tr>
                        <td>Users Analyzed</td>
                        <td className="text-end"><strong>{formatNumber(textUsersAnalyzed)}</strong></td>
                      </tr>
                      <tr>
                        <td>Categories</td>
                        <td className="text-end">
                          <strong>{Object.keys(textResults.category_results || {}).length}</strong>
                        </td>
                      </tr>
                      <tr>
                        <td>Errors</td>
                        <td className="text-end">
                          <Badge bg={textErrorCount > 0 ? 'warning' : 'success'}>
                            {textErrorCount}
                          </Badge>
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                </>
              ) : (
                <Alert variant="secondary">
                  No text analysis results available
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>

        <Col lg={6}>
          <Card>
            <Card.Header className="bg-primary text-white">
              <h6 className="mb-0">Metrics Analysis Summary</h6>
            </Card.Header>
            <Card.Body>
              {loadingMetricsResults ? (
                <div className="text-center py-4">
                  <Spinner animation="border" variant="primary" />
                  <p className="mt-2">Loading metrics analysis results...</p>
                </div>
              ) : metricsResults ? (
                <>
                  <Alert variant={metricsResults.status === 'completed' || metricsResults.analysis_completed ? 'success' : 'warning'}>
                    <FaCheckCircle className="me-2" />
                    Status: {metricsResults.status || (metricsResults.analysis_completed ? 'completed' : 'in_progress')}
                  </Alert>
                  <Table responsive striped size="sm">
                    <tbody>
                      <tr>
                        <td>Users Analyzed</td>
                        <td className="text-end"><strong>{formatNumber(metricsUsersAnalyzed)}</strong></td>
                      </tr>
                      <tr>
                        <td>Categories</td>
                        <td className="text-end">
                          <strong>{Object.keys(metricsResults.category_results || {}).length}</strong>
                        </td>
                      </tr>
                      <tr>
                        <td>Errors</td>
                        <td className="text-end">
                          <Badge bg={metricsErrorCount > 0 ? 'warning' : 'success'}>
                            {metricsErrorCount}
                          </Badge>
                        </td>
                      </tr>
                    </tbody>
                  </Table>
                </>
              ) : (
                <Alert variant="secondary">
                  No metrics analysis results available
                </Alert>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Category Breakdown */}
      <Card>
        <Card.Header>
          <h6 className="mb-0">Category Breakdown</h6>
        </Card.Header>
        <Card.Body>
          <Table responsive hover>
            <thead>
              <tr>
                <th>Category</th>
                <th className="text-center">Text Analysis Users</th>
                <th className="text-center">Metrics Analysis Users</th>
                <th className="text-center">Avg Followers (Metrics)</th>
                <th className="text-center">Avg Engagement (Metrics)</th>
              </tr>
            </thead>
            <tbody>
              {categories.map(category => {
                const textData = textResults?.category_results?.[category];
                const metricsData = metricsResults?.category_results?.[category];
                
                return (
                  <tr key={category}>
                    <td><strong>{category}</strong></td>
                    <td className="text-center">
                      {textData ? (
                        <Badge bg="success">{textData.total_users || '-'}</Badge>
                      ) : '-'}
                    </td>
                    <td className="text-center">
                      {metricsData ? (
                        <Badge bg="primary">{metricsData.total_users || '-'}</Badge>
                      ) : '-'}
                    </td>
                    <td className="text-center">
                      {metricsData?.avg_follower_count 
                        ? formatNumber(Math.round(metricsData.avg_follower_count))
                        : '-'}
                    </td>
                    <td className="text-center">
                      {metricsData?.avg_engagement 
                        ? formatNumber(Math.round(metricsData.avg_engagement))
                        : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </div>
  );
};

export default CombinedOverview;