import React, { useState } from 'react';
import { Card, ListGroup, Badge, Table, Button, ButtonGroup, ProgressBar, Row, Col } from 'react-bootstrap';
import { useAuth } from '../../../contexts/AuthContext';
import EditCategoryModal from '../modals/EditCategoryModal';
import MoveSubcategoryModal from '../modals/MoveSubcategoryModal';
import CategoryStatsModal from '../modals/CategoryStatsModal';

const DatasetDetailsTab = ({ categoryStats, metadataDetails, onCategoryUpdate }) => {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [expandedCategories, setExpandedCategories] = useState({});

  const handleEditCategory = (category) => {
    setSelectedCategory(category);
    setShowEditModal(true);
  };

  const handleMoveSubcategory = () => {
    setShowMoveModal(true);
  };

  const handleViewStats = (category) => {
    setSelectedCategory(category);
    setShowStatsModal(true);
  };

  const handleEditSuccess = (result) => {
    // Notify parent component to refresh data
    if (onCategoryUpdate) {
      onCategoryUpdate(result);
    }
  };

  const handleMoveSuccess = (result) => {
    // Notify parent component to refresh data
    if (onCategoryUpdate) {
      onCategoryUpdate(result);
    }
  };

  const toggleCategory = (category) => {
    setExpandedCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const getProgressVariant = (percentage) => {
    if (percentage >= 80) return 'success';
    if (percentage >= 50) return 'info';
    if (percentage >= 20) return 'warning';
    return 'danger';
  };

  const getDatasetHealth = () => {
    const downloadPercentage = metadataDetails?.statistics?.download_percentage || 0;
    if (downloadPercentage >= 80) return { status: 'Excellent', color: 'success' };
    if (downloadPercentage >= 50) return { status: 'Good', color: 'info' };
    if (downloadPercentage >= 20) return { status: 'Fair', color: 'warning' };
    return { status: 'Needs Attention', color: 'danger' };
  };

  return (
    <>
      {/* Overall Download Statistics */}
      {metadataDetails?.statistics && (
        <Card className="mb-3">
          <Card.Header>
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Download Statistics</h5>
              <Badge bg={getDatasetHealth().color}>
                Dataset Health: {getDatasetHealth().status}
              </Badge>
            </div>
          </Card.Header>
          <Card.Body>
            <Row className="mb-3">
              <Col md={3}>
                <Card className="text-center">
                  <Card.Body>
                    <h4>{metadataDetails.statistics.total_users || 0}</h4>
                    <p className="text-muted mb-0">Total Users</p>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="text-center">
                  <Card.Body>
                    <h4 className="text-success">{metadataDetails.statistics.downloaded_users || 0}</h4>
                    <p className="text-muted mb-0">Downloaded</p>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="text-center">
                  <Card.Body>
                    <h4 className="text-warning">{metadataDetails.statistics.non_downloaded_users || 0}</h4>
                    <p className="text-muted mb-0">Not Downloaded</p>
                  </Card.Body>
                </Card>
              </Col>
              <Col md={3}>
                <Card className="text-center">
                  <Card.Body>
                    <h4 className="text-info">{metadataDetails.statistics.download_percentage?.toFixed(1) || 0}%</h4>
                    <p className="text-muted mb-0">Download Rate</p>
                  </Card.Body>
                </Card>
              </Col>
            </Row>
            
            <ProgressBar 
              now={metadataDetails.statistics.download_percentage || 0} 
              variant={getProgressVariant(metadataDetails.statistics.download_percentage || 0)}
              label={`${metadataDetails.statistics.download_percentage?.toFixed(1) || 0}% Downloaded`}
              style={{ height: '25px' }}
            />
          </Card.Body>
        </Card>
      )}

      <Card>
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Category Statistics</h5>
            {isAdmin && (
              <Button
                variant="outline-warning"
                size="sm"
                onClick={handleMoveSubcategory}
                title="Move Subcategory Between Categories"
              >
                <i className="bi bi-arrow-left-right me-2"></i>
                Move Subcategory
              </Button>
            )}
          </div>
        </Card.Header>
        <Card.Body>
          {categoryStats && (
            <ListGroup variant="flush">
              <ListGroup.Item className="d-flex justify-content-between">
                <strong>Total Categories:</strong>
                <Badge bg="primary">{categoryStats.statistics.total_categories}</Badge>
              </ListGroup.Item>
              <ListGroup.Item className="d-flex justify-content-between">
                <strong>Total Subcategories:</strong>
                <Badge bg="info">{categoryStats.statistics.total_subcategories}</Badge>
              </ListGroup.Item>
              <ListGroup.Item className="d-flex justify-content-between">
                <strong>Average Subcategories per Category:</strong>
                <span>{categoryStats.statistics.average_subcategories_per_category}</span>
              </ListGroup.Item>
            </ListGroup>
          )}
        </Card.Body>
      </Card>

      <Card className="mt-3">
        <Card.Header>
          <h5 className="mb-0">Categories Overview with Download Status</h5>
        </Card.Header>
        <Card.Body className="p-0">
          {categoryStats && metadataDetails?.statistics?.users_per_category && (
            <Table responsive hover className="mb-0">
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Category</th>
                  <th>Total Users</th>
                  <th>Downloaded</th>
                  <th>Progress</th>
                  <th width="150">Actions</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(categoryStats.categories).map(([category, subcats]) => {
                  const categoryData = metadataDetails.statistics.users_per_category[category] || {
                    total: 0,
                    downloaded: 0,
                    non_downloaded: 0
                  };
                  const downloadPercentage = categoryData.total > 0 
                    ? (categoryData.downloaded / categoryData.total * 100) 
                    : 0;
                  
                  return (
                    <React.Fragment key={category}>
                      <tr>
                        <td style={{ textAlign: 'left' }}>
                          <Button
                            variant="link"
                            className="p-0 text-decoration-none text-dark"
                            style={{ textAlign: 'left' }}
                            onClick={() => toggleCategory(category)}
                          >
                            <i className={`bi bi-chevron-${expandedCategories[category] ? 'down' : 'right'} me-2`}></i>
                            {category}
                          </Button>
                        </td>
                        <td>
                          <Badge bg="secondary">{categoryData.total} users</Badge>
                        </td>
                        <td>
                          <Badge bg="success">{categoryData.downloaded} downloaded</Badge>
                        </td>
                        <td>
                          <div style={{ minWidth: '150px' }}>
                            <ProgressBar 
                              now={downloadPercentage} 
                              variant={getProgressVariant(downloadPercentage)}
                              label={`${downloadPercentage.toFixed(0)}%`}
                              style={{ height: '20px' }}
                            />
                          </div>
                        </td>
                        <td>
                          <ButtonGroup size="sm">
                            <Button
                              variant="outline-info"
                              size="sm"
                              onClick={() => handleViewStats(category)}
                              title="View Statistics"
                            >
                              <i className="bi bi-graph-up"></i>
                            </Button>
                            {isSuperAdmin && (
                              <Button
                                variant="outline-primary"
                                size="sm"
                                onClick={() => handleEditCategory(category)}
                                title="Edit Category Name"
                              >
                                <i className="bi bi-pencil"></i>
                              </Button>
                            )}
                          </ButtonGroup>
                        </td>
                      </tr>
                      {expandedCategories[category] && categoryData.subcategories && (
                        <tr>
                          <td colSpan="5" className="bg-light" style={{ paddingLeft: '3rem' }}>
                            <div className="py-2">
                              <Table responsive size="sm" className="mb-0">
                                <thead>
                                  <tr>
                                    <th>Subcategory</th>
                                    <th>Total</th>
                                    <th>Downloaded</th>
                                    <th>Not Downloaded</th>
                                    <th>Progress</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {Object.entries(categoryData.subcategories).map(([subcat, data]) => {
                                    const subDownloadPercentage = data.total > 0 
                                      ? (data.downloaded / data.total * 100) 
                                      : 0;
                                    
                                    return (
                                      <tr key={subcat}>
                                        <td>
                                          <i className="bi bi-dot me-2"></i>
                                          {subcat}
                                        </td>
                                        <td>{data.total}</td>
                                        <td className="text-success">{data.downloaded}</td>
                                        <td className="text-warning">{data.non_downloaded}</td>
                                        <td>
                                          <ProgressBar 
                                            now={subDownloadPercentage} 
                                            variant={getProgressVariant(subDownloadPercentage)}
                                            style={{ height: '15px', minWidth: '100px' }}
                                          />
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </Table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      {/* Edit Category Modal */}
      <EditCategoryModal
        show={showEditModal}
        onHide={() => setShowEditModal(false)}
        category={selectedCategory}
        onSuccess={handleEditSuccess}
      />

      {/* Move Subcategory Modal */}
      <MoveSubcategoryModal
        show={showMoveModal}
        onHide={() => setShowMoveModal(false)}
        categoryStats={categoryStats}
        onSuccess={handleMoveSuccess}
      />

      {/* Category Statistics Modal */}
      <CategoryStatsModal
        show={showStatsModal}
        onHide={() => setShowStatsModal(false)}
        category={selectedCategory}
      />
    </>
  );
};

export default DatasetDetailsTab;