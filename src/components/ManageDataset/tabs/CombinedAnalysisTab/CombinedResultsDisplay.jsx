import React, { useState } from 'react';
import { Container, Tabs, Tab, Badge, Button, Row, Col, Spinner } from 'react-bootstrap';
import CategoryResultsTab from './CategoryResultsTab';
import CombinedOverview from './CombinedOverview';
import CombinedErrorLog from './CombinedErrorLog';
import { FaSync, FaDownload } from 'react-icons/fa';

const CombinedResultsDisplay = ({
  textResults,
  metricsResults,
  textErrors,
  metricsErrors,
  categoryStats,
  onRefreshTextResults,
  onRefreshMetricsResults,
  loadingTextResults,
  loadingMetricsResults
}) => {
  const [activeTab, setActiveTab] = useState('overview');

  // Get all unique categories from both results
  const getAllCategories = () => {
    const categories = new Set();
    
    if (textResults?.category_results) {
      Object.keys(textResults.category_results).forEach(cat => categories.add(cat));
    }
    
    if (metricsResults?.category_results) {
      Object.keys(metricsResults.category_results).forEach(cat => categories.add(cat));
    }
    
    // Debug logging
    console.log('Text Results:', textResults);
    console.log('Metrics Results:', metricsResults);
    console.log('Categories found:', Array.from(categories));
    
    return Array.from(categories).sort();
  };

  const categories = getAllCategories();
  const totalErrors = (textErrors?.length || 0) + (metricsErrors?.length || 0);

  const exportCombinedResults = () => {
    const combinedData = {
      exportDate: new Date().toISOString(),
      textAnalysis: textResults,
      metricsAnalysis: metricsResults,
      errors: {
        text: textErrors,
        metrics: metricsErrors
      }
    };
    
    const dataStr = JSON.stringify(combinedData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `combined_analysis_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  return (
    <Container fluid className="mt-4">
      <Row className="mb-3">
        <Col>
          <h4>Analysis Results</h4>
        </Col>
        <Col xs="auto">
          <Button 
            variant="outline-primary" 
            size="sm" 
            onClick={() => {
              onRefreshTextResults();
              onRefreshMetricsResults();
            }}
            className="me-2"
            disabled={loadingTextResults || loadingMetricsResults}
          >
            {(loadingTextResults || loadingMetricsResults) ? (
              <>
                <Spinner animation="border" size="sm" className="me-2" />
                Loading...
              </>
            ) : (
              <>
                <FaSync className="me-2" />
                Refresh All
              </>
            )}
          </Button>
          <Button 
            variant="outline-success" 
            size="sm"
            onClick={exportCombinedResults}
          >
            <FaDownload className="me-2" />
            Export Combined
          </Button>
        </Col>
      </Row>

      <Tabs activeKey={activeTab} onSelect={setActiveTab} className="mb-3">
        {/* Overview Tab */}
        <Tab eventKey="overview" title="Overview">
          <CombinedOverview
            textResults={textResults}
            metricsResults={metricsResults}
            textErrors={textErrors}
            metricsErrors={metricsErrors}
            categories={categories}
            loadingTextResults={loadingTextResults}
            loadingMetricsResults={loadingMetricsResults}
          />
        </Tab>

        {/* Category Tabs */}
        {categories.map(category => {
          const textData = textResults?.category_results?.[category];
          const metricsData = metricsResults?.category_results?.[category];
          const hasData = textData || metricsData;
          
          if (!hasData) return null;
          
          return (
            <Tab 
              key={category} 
              eventKey={category}
              title={
                <span>
                  {category}
                  <Badge bg="secondary" className="ms-2">
                    {metricsData?.total_users || textData?.total_users || 0}
                  </Badge>
                </span>
              }
            >
              <CategoryResultsTab
                category={category}
                textData={textData}
                metricsData={metricsData}
              />
            </Tab>
          );
        })}

        {/* Errors Tab */}
        {totalErrors > 0 && (
          <Tab 
            eventKey="errors" 
            title={
              <span>
                Errors
                <Badge bg="danger" className="ms-2">{totalErrors}</Badge>
              </span>
            }
          >
            <CombinedErrorLog
              textErrors={textErrors}
              metricsErrors={metricsErrors}
            />
          </Tab>
        )}
      </Tabs>
    </Container>
  );
};

export default CombinedResultsDisplay;