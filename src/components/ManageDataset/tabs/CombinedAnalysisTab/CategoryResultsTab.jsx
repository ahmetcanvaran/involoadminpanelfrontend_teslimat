import React, { useState } from 'react';
import { Tab, Nav, Row, Col, Card } from 'react-bootstrap';
import CategoryMetrics from '../AnalyzeMetricsTab/CategoryMetrics';
import TopWordsTab from '../../components/TextAnalysis/TopWordsTab';
import TopHashtagsTab from '../../components/TextAnalysis/TopHashtagsTab';
import TopEmojisTab from '../../components/TextAnalysis/TopEmojisTab';

const CategoryResultsTab = ({ category, textData, metricsData }) => {
  const [activeSubTab, setActiveSubTab] = useState(metricsData ? 'metrics' : 'text');
  const [textActiveTab, setTextActiveTab] = useState('words');
  const [dataSource, setDataSource] = useState('posts');
  
  // Filter states for text analysis tabs
  const [filters, setFilters] = useState({
    searchTerm: '',
    sortBy: 'frequency',
    minFrequency: 1
  });
  
  const handleFilterChange = (filterKey, value) => {
    setFilters(prev => ({
      ...prev,
      [filterKey]: value
    }));
  };

  // Process text data for the specific category
  const getTextDataForTab = (tabType) => {
    if (!textData) return {};
    
    // Handle the new data structure where textData has posts and biographies
    const sourceKey = dataSource === 'posts' ? 'posts' : 'biographies';
    const sourceData = textData[sourceKey];
    if (!sourceData) return {};
    
    let data = {};
    
    // The new structure has items as array of {item: str, count: int}
    if (tabType === 'words' && sourceData.top_words) {
      sourceData.top_words.forEach(wordItem => {
        if (wordItem.item && wordItem.count) {
          data[wordItem.item] = wordItem.count;
        }
      });
    } else if (tabType === 'hashtags' && sourceData.top_hashtags) {
      sourceData.top_hashtags.forEach(hashtagItem => {
        if (hashtagItem.item && hashtagItem.count) {
          data[hashtagItem.item] = hashtagItem.count;
        }
      });
    } else if (tabType === 'emojis' && sourceData.top_emojis) {
      sourceData.top_emojis.forEach(emojiItem => {
        if (emojiItem.item && emojiItem.count) {
          data[emojiItem.item] = emojiItem.count;
        }
      });
    }
    
    return data;
  };

  return (
    <Tab.Container activeKey={activeSubTab}>
      <Row>
        <Col sm={12}>
          <Nav variant="pills" className="mb-3">
            {metricsData && (
              <Nav.Item>
                <Nav.Link 
                  eventKey="metrics"
                  onClick={() => setActiveSubTab('metrics')}
                  className="me-2"
                >
                  Metrics Analysis
                </Nav.Link>
              </Nav.Item>
            )}
            {textData && (
              <Nav.Item>
                <Nav.Link 
                  eventKey="text"
                  onClick={() => setActiveSubTab('text')}
                >
                  Text Analysis
                </Nav.Link>
              </Nav.Item>
            )}
          </Nav>
        </Col>
      </Row>

      <Tab.Content>
        {/* Metrics Analysis Tab */}
        {metricsData && (
          <Tab.Pane eventKey="metrics">
            <CategoryMetrics 
              category={category}
              metrics={metricsData}
            />
          </Tab.Pane>
        )}

        {/* Text Analysis Tab */}
        {textData && (
          <Tab.Pane eventKey="text">
            <Card>
              <Card.Body>
                {/* Data Source Selector */}
                <div className="mb-3">
                  <label className="me-2">Data Source:</label>
                  <div className="btn-group" role="group">
                    <button
                      type="button"
                      className={`btn btn-sm ${dataSource === 'posts' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => setDataSource('posts')}
                    >
                      Posts
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${dataSource === 'biographies' ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => setDataSource('biographies')}
                    >
                      Biographies
                    </button>
                  </div>
                </div>

                {/* Text Analysis Tabs */}
                <Nav variant="tabs" className="mb-3">
                  <Nav.Item>
                    <Nav.Link 
                      active={textActiveTab === 'words'}
                      onClick={() => setTextActiveTab('words')}
                    >
                      Top Words
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link 
                      active={textActiveTab === 'hashtags'}
                      onClick={() => setTextActiveTab('hashtags')}
                    >
                      Top Hashtags
                    </Nav.Link>
                  </Nav.Item>
                  <Nav.Item>
                    <Nav.Link 
                      active={textActiveTab === 'emojis'}
                      onClick={() => setTextActiveTab('emojis')}
                    >
                      Top Emojis
                    </Nav.Link>
                  </Nav.Item>
                </Nav>

                {/* Content based on active tab */}
                {textActiveTab === 'words' && (
                  <TopWordsTab 
                    data={getTextDataForTab('words')}
                    filters={filters}
                    onFilterChange={handleFilterChange}
                    selectedCategory={category}
                    dataSource={dataSource}
                  />
                )}
                {textActiveTab === 'hashtags' && (
                  <TopHashtagsTab 
                    data={getTextDataForTab('hashtags')}
                    filters={filters}
                    onFilterChange={handleFilterChange}
                    selectedCategory={category}
                    dataSource={dataSource}
                  />
                )}
                {textActiveTab === 'emojis' && (
                  <TopEmojisTab 
                    data={getTextDataForTab('emojis')}
                    filters={filters}
                    onFilterChange={handleFilterChange}
                    selectedCategory={category}
                    dataSource={dataSource}
                  />
                )}
              </Card.Body>
            </Card>
          </Tab.Pane>
        )}
      </Tab.Content>
    </Tab.Container>
  );
};

export default CategoryResultsTab;