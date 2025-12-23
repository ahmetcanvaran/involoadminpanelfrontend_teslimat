import React, { useState } from 'react';
import { 
  Card, 
  Nav, 
  Tab, 
  Form, 
  Button, 
  Dropdown,
  Badge,
  Alert
} from 'react-bootstrap';
import TopWordsTab from './TopWordsTab';
import TopHashtagsTab from './TopHashtagsTab';
import TopEmojisTab from './TopEmojisTab';
import TopErrorsTab from './TopErrorsTab';

const ResultsDisplay = ({ resultsData, activeTab, setActiveTab, categoryStats }) => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [dataSource, setDataSource] = useState('posts');
  const [filters, setFilters] = useState({
    minFrequency: 1,
    sortBy: 'frequency',
    searchTerm: ''
  });

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleExport = () => {
    if (activeTab === 'errors') {
      // Export errors
      const errors = resultsData?.errors || [];
      const csvContent = [
        ['Analysis Errors Report'],
        [`Total Errors: ${errors.length}`],
        [''],
        ['Index', 'Error Message'],
        ...errors.map((error, index) => [index + 1, error])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `text_analysis_errors_${Date.now()}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } else {
      const dataToExport = getCurrentTabData();
      const dataType = activeTab === 'words' ? 'Words' : 
                       activeTab === 'hashtags' ? 'Hashtags' : 'Emojis';
      
      const csvContent = [
        [`Top ${dataType} Analysis - ${selectedCategory === 'all' ? 'All Categories' : selectedCategory}`],
        [`Data Source: ${dataSource === 'posts' ? 'Posts' : 'Biographies'}`],
        [''],
        ['Rank', 'Text', 'Frequency'],
        ...Object.entries(dataToExport).map(([text, frequency], index) => [
          index + 1, text, frequency
        ])
      ].map(row => row.join(',')).join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `text_analysis_${dataType.toLowerCase()}_${Date.now()}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const getCurrentTabData = () => {
    console.log('Getting current tab data:', { resultsData, selectedCategory, dataSource, activeTab });
    
    if (!resultsData?.category_results) {
      console.log('No category_results found in resultsData');
      return {};
    }
    
    let categoryData = {};
    
    if (selectedCategory === 'all') {
      // Aggregate data from all categories
      Object.entries(resultsData.category_results).forEach(([catName, catData]) => {
        //console.log(`Processing category: ${catName}`, catData);
        
        // Check if the category data has the expected structure
        if (catData && typeof catData === 'object') {
          const sourceData = catData[dataSource];
          //console.log(`Source data for ${dataSource}:`, sourceData);
          
          if (sourceData && typeof sourceData === 'object') {
            // Handle new top-analysis-items structure with arrays
            let tabData;
            if (activeTab === 'words' && sourceData.top_words) {
              tabData = sourceData.top_words;
            } else if (activeTab === 'hashtags' && sourceData.top_hashtags) {
              tabData = sourceData.top_hashtags;
            } else if (activeTab === 'emojis' && sourceData.top_emojis) {
              tabData = sourceData.top_emojis;
            } else {
              // Fallback to old structure
              tabData = activeTab === 'words' ? sourceData.words :
                       activeTab === 'hashtags' ? sourceData.hashtags :
                       sourceData.emojis;
            }
            
            //console.log(`Tab data for ${activeTab}:`, tabData);
            
            // Handle array format from top-analysis-items
            if (Array.isArray(tabData)) {
              tabData.forEach(item => {
                if (item.item && typeof item.count === 'number') {
                  categoryData[item.item] = (categoryData[item.item] || 0) + item.count;
                }
              });
            } else if (tabData && typeof tabData === 'object') {
              // Handle old object format
              Object.entries(tabData).forEach(([key, value]) => {
                if (typeof value === 'number') {
                  categoryData[key] = (categoryData[key] || 0) + value;
                }
              });
            }
          }
        }
      });
    } else {
      // Get data for specific category
      const catData = resultsData.category_results[selectedCategory];
      console.log(`Selected category data for ${selectedCategory}:`, catData);
      
      if (catData && catData[dataSource]) {
        const sourceData = catData[dataSource];
        
        // Handle new top-analysis-items structure with arrays
        let tabData;
        if (activeTab === 'words' && sourceData.top_words) {
          tabData = sourceData.top_words;
        } else if (activeTab === 'hashtags' && sourceData.top_hashtags) {
          tabData = sourceData.top_hashtags;
        } else if (activeTab === 'emojis' && sourceData.top_emojis) {
          tabData = sourceData.top_emojis;
        } else {
          // Fallback to old structure
          tabData = activeTab === 'words' ? sourceData.words :
                   activeTab === 'hashtags' ? sourceData.hashtags :
                   sourceData.emojis;
        }
        
        // Convert array format to object format for consistency
        if (Array.isArray(tabData)) {
          categoryData = {};
          tabData.forEach(item => {
            if (item.item && typeof item.count === 'number') {
              categoryData[item.item] = item.count;
            }
          });
        } else {
          categoryData = tabData;
        }
      }
    }
    
    console.log('Final category data:', categoryData);
    return categoryData || {};
  };

  const categories = resultsData?.category_results 
    ? Object.keys(resultsData.category_results)
    : [];

  const currentData = getCurrentTabData();
  const hasData = Object.keys(currentData).length > 0;
  
  console.log('ResultsDisplay render:', {
    resultsData,
    categories,
    currentData,
    hasData,
    activeTab,
    selectedCategory,
    dataSource
  });

  return (
    <Card>
      <Card.Header>
        <div className="d-flex justify-content-between align-items-center">
          <Nav variant="tabs" activeKey={activeTab} onSelect={setActiveTab}>
            <Nav.Item>
              <Nav.Link eventKey="words">
                <i className="bi bi-file-text me-2"></i>
                Top Words
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="hashtags">
                <i className="bi bi-hash me-2"></i>
                Top Hashtags
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="emojis">
                <i className="bi bi-emoji-smile me-2"></i>
                Top Emojis
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="errors">
                <i className="bi bi-exclamation-triangle me-2"></i>
                Errors
                {resultsData?.errors && resultsData.errors.length > 0 && (
                  <Badge bg="danger" className="ms-2">
                    {resultsData.errors.length}
                  </Badge>
                )}
              </Nav.Link>
            </Nav.Item>
          </Nav>
          
          <div className="d-flex gap-2 align-items-center">
            {activeTab !== 'errors' && (
              <>
                <Form.Select 
                  size="sm" 
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  style={{ width: '150px' }}
                >
                  <option value="all">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </Form.Select>

                <Form.Select 
                  size="sm" 
                  value={dataSource}
                  onChange={(e) => setDataSource(e.target.value)}
                  style={{ width: '120px' }}
                >
                  <option value="posts">Posts</option>
                  <option value="biography">Biographies</option>
                </Form.Select>
              </>
            )}
            
            <Dropdown>
              <Dropdown.Toggle size="sm" variant="outline-primary">
                <i className="bi bi-download me-1"></i>
                Export
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item onClick={handleExport}>
                  <i className="bi bi-file-earmark-csv me-2"></i>
                  Export as CSV
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
        </div>
      </Card.Header>
      
      <Card.Body>
        {resultsData?.total_users_analyzed && (
          <Alert variant="success" className="mb-3">
            <div className="d-flex justify-content-between align-items-center">
              <span>
                <i className="bi bi-check-circle me-2"></i>
                Successfully analyzed {resultsData.total_users_analyzed} users
              </span>
              {resultsData.errors && resultsData.errors.length > 0 && (
                <Badge bg="warning" text="dark">
                  {resultsData.errors.length} errors
                </Badge>
              )}
            </div>
          </Alert>
        )}

        {activeTab === 'errors' ? (
          <TopErrorsTab 
            errors={resultsData?.errors || []}
            totalErrors={resultsData?.errors?.length || 0}
          />
        ) : hasData ? (
          <Tab.Container activeKey={activeTab}>
            <Tab.Content>
              <Tab.Pane eventKey="words">
                <TopWordsTab 
                  data={currentData}
                  filters={filters}
                  onFilterChange={handleFilterChange}
                />
              </Tab.Pane>
              <Tab.Pane eventKey="hashtags">
                <TopHashtagsTab 
                  data={currentData}
                  filters={filters}
                  onFilterChange={handleFilterChange}
                />
              </Tab.Pane>
              <Tab.Pane eventKey="emojis">
                <TopEmojisTab 
                  data={currentData}
                  filters={filters}
                  onFilterChange={handleFilterChange}
                />
              </Tab.Pane>
            </Tab.Content>
          </Tab.Container>
        ) : (
          <Alert variant="info" className="text-center">
            <i className="bi bi-info-circle fs-1 d-block mb-2"></i>
            No data available for the selected category and source combination
          </Alert>
        )}
      </Card.Body>
    </Card>
  );
};

export default ResultsDisplay;