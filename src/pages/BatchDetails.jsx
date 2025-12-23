import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Container, 
  Card, 
  Alert, 
  Spinner, 
  Button, 
  Row, 
  Col,
  Dropdown,
  Pagination,
  Badge,
  Form,
  Table
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { datasetAPI } from '../services/api';

const BatchDetails = () => {
  const { batchId } = useParams();
  const navigate = useNavigate();
  
  // State for batch metadata
  const [batchInfo, setBatchInfo] = useState(null);
  
  // State for user data with pagination
  const [userData, setUserData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Pagination state
  const [pagination, setPagination] = useState({
    page: 1,
    perPage: 10,
    totalItems: 0,
    totalPages: 0
  });
  
  // Common page sizes for dropdown
  const pageSizeOptions = [5, 10, 25, 50, 100];

  // Helper function to parse DD/MM/YYYY HH:MM:ss format
  const parseCustomDate = (dateString) => {
    if (!dateString) return null;
    
    try {
      // Check if it's in DD/MM/YYYY HH:MM:ss format
      const regex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/;
      const match = dateString.match(regex);
      
      if (match) {
        const [, day, month, year, hour, minute, second] = match;
        // Create date object using year, month (0-based), day, hour, minute, second
        return new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 
                       parseInt(hour), parseInt(minute), parseInt(second));
      }
      
      // Fallback: try parsing as-is
      const fallbackDate = new Date(dateString);
      return isNaN(fallbackDate.getTime()) ? null : fallbackDate;
    } catch (error) {
      console.warn('Date parsing error:', error);
      return null;
    }
  };

  // Helper function to format date for display
  const formatDateTime = (dateString) => {
    const parsedDate = parseCustomDate(dateString);
    if (!parsedDate) return 'Never';
    
    try {
      return parsedDate.toLocaleString();
    } catch (error) {
      return 'Never';
    }
  };

  // Fetch initial batch info
  useEffect(() => {
    const fetchBatchInfo = async () => {
      try {
        setLoading(true);
        
        // Fetch basic batch information without users first
        const response = await datasetAPI.getBatchInfo(batchId);
        
        // Store the batch info
        setBatchInfo(response);
        
        // Now fetch the first page of users
        await fetchUsers(1, pagination.perPage);
      } catch (err) {
        console.error('Error fetching batch details:', err);
        setError('Failed to load batch details. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchBatchInfo();
  }, [batchId]);

  // Function to fetch users with pagination
  const fetchUsers = async (page, perPage) => {
    try {
      setLoading(true);
      const response = await datasetAPI.getBatchUsers(batchId, page, perPage);
      
      if (response.status !== 'success') {
        setError(`Failed to fetch users: ${response.message}`);
        return;
      }
      
      // Extract data and update state
      const { users, pagination: paginationData } = response.data;
      
      // Update user data
      setUserData(users || []);
      
      // Update pagination state
      setPagination({
        page: paginationData.page,
        perPage: paginationData.per_page,
        totalItems: paginationData.total_items,
        totalPages: paginationData.total_pages
      });
      
      setError('');
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load user data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle page change
  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > pagination.totalPages) return;
    fetchUsers(newPage, pagination.perPage);
  };

  // Handle per page change
  const handlePerPageChange = (newPerPage) => {
    fetchUsers(1, newPerPage); // Reset to first page when changing items per page
  };

  // Generate pagination items
  const paginationItems = [];
  if (pagination.totalPages > 0) {
    // Add First and Previous buttons
    paginationItems.push(
      <Pagination.First 
        key="first" 
        onClick={() => handlePageChange(1)}
        disabled={pagination.page === 1}
      />
    );
    paginationItems.push(
      <Pagination.Prev 
        key="prev" 
        onClick={() => handlePageChange(pagination.page - 1)}
        disabled={pagination.page === 1}
      />
    );
    
    // Add page numbers
    let startPage = Math.max(1, pagination.page - 2);
    let endPage = Math.min(pagination.totalPages, startPage + 4);
    
    // Adjust startPage if we're near the end
    if (endPage - startPage < 4) {
      startPage = Math.max(1, endPage - 4);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      paginationItems.push(
        <Pagination.Item 
          key={i} 
          active={i === pagination.page}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </Pagination.Item>
      );
    }
    
    // Add Next and Last buttons
    paginationItems.push(
      <Pagination.Next 
        key="next" 
        onClick={() => handlePageChange(pagination.page + 1)}
        disabled={pagination.page === pagination.totalPages}
      />
    );
    paginationItems.push(
      <Pagination.Last 
        key="last" 
        onClick={() => handlePageChange(pagination.totalPages)}
        disabled={pagination.page === pagination.totalPages}
      />
    );
  }

  // Render loading state
  if (loading && !userData.length) {
    return (
      <>
        <Navigation />
        <Container className="d-flex justify-content-center align-items-center" style={{ height: '80vh' }}>
          <Spinner animation="border" />
        </Container>
      </>
    );
  }

  // Render error state
  if (error && !userData.length && !batchInfo) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Alert variant="danger">{error}</Alert>
          <Button variant="primary" onClick={() => navigate('/manage-dataset')}>
            Back to Dataset Management
          </Button>
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <Container className="mt-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>Batch Details</h1>
          <Button variant="outline-secondary" onClick={() => navigate('/manage-dataset')}>
            <i className="bi bi-arrow-left me-2"></i>
            Back to Dataset
          </Button>
        </div>
        
        {error && <Alert variant="danger" className="mb-4">{error}</Alert>}
        
        {/* Batch Information Card */}
        {batchInfo && (
          <Card className="mb-4">
            <Card.Body>
              <Row>
                <Col md={8}>
                  <h5>Batch Information</h5>
                  <p className="mb-2">
                    <strong>Batch ID:</strong> <code>{batchInfo.batch_id}</code>
                  </p>
                  <p className="mb-2">
                    <strong>Last Edited:</strong> {formatDateTime(batchInfo.last_edited)}
                  </p>
                  <p className="mb-0">
                    <strong>Total Users:</strong> {batchInfo.number_of_users || pagination.totalItems}
                  </p>
                </Col>
                <Col md={4} className="d-flex justify-content-end align-items-center">
                  <Button 
                    variant="primary" 
                    onClick={() => console.log('Download batch functionality here')}
                  >
                    <i className="bi bi-download me-2"></i>
                    Download Batch Data
                  </Button>
                </Col>
              </Row>
            </Card.Body>
          </Card>
        )}
        
        {/* Users Data Card with Pagination Controls */}
        <Card>
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="mb-0">User Data</h5>
              
              {/* Pagination Controls */}
              <div className="d-flex align-items-center">
                {loading && <Spinner animation="border" size="sm" className="me-2" />}
                
                <span className="me-3">
                  Showing {userData.length ? (pagination.page - 1) * pagination.perPage + 1 : 0} - {Math.min(pagination.page * pagination.perPage, pagination.totalItems)} of {pagination.totalItems}
                </span>
                
                {/* Per Page Dropdown */}
                <Dropdown className="me-2">
                  <Dropdown.Toggle variant="outline-secondary" id="dropdown-page-size">
                    {pagination.perPage} per page
                  </Dropdown.Toggle>
                  
                  <Dropdown.Menu>
                    {pageSizeOptions.map(size => (
                      <Dropdown.Item 
                        key={size} 
                        onClick={() => handlePerPageChange(size)}
                        active={pagination.perPage === size}
                      >
                        {size} per page
                      </Dropdown.Item>
                    ))}
                  </Dropdown.Menu>
                </Dropdown>
              </div>
            </div>
            
            {/* Data Table */}
            {userData.length > 0 ? (
              <>
                <div className="table-responsive">
                  <Table responsive striped hover>
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Instagram URL</th>
                        <th>Profile Name</th>
                        <th>Followers</th>
                        <th>Posts</th>
                        <th>Account Type</th>
                        <th>Private</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userData.map((user, index) => {
                        const profileData = user.user_profile_data;
                        const rowNumber = (pagination.page - 1) * pagination.perPage + index + 1;
                        
                        return (
                          <tr key={index}>
                            <td>{rowNumber}</td>
                            <td>
                              <a href={user.ig_url} target="_blank" rel="noopener noreferrer">
                                {user.ig_url.replace('https://www.instagram.com/', '@')}
                              </a>
                            </td>
                            <td>
                              {profileData?.profile_name || 'N/A'}
                              {profileData?.is_verified && (
                                <Badge bg="info" className="ms-2">Verified</Badge>
                              )}
                            </td>
                            <td>{profileData?.followers?.toLocaleString() || 'N/A'}</td>
                            <td>{profileData?.posts_count || 'N/A'}</td>
                            <td>
                              {profileData?.is_business_account ? 'Business' :
                               profileData?.is_professional_account ? 'Professional' :
                               'Personal'}
                            </td>
                            <td>
                              {profileData?.is_private ? (
                                <Badge bg="secondary">Yes</Badge>
                              ) : (
                                <Badge bg="success">No</Badge>
                              )}
                            </td>
                            <td>
                              <Button 
                                size="sm" 
                                variant="outline-primary"
                                onClick={() => {
                                  // Navigate to user details page
                                  const encodedUrl = encodeURIComponent(user.ig_url);
                                  navigate(`/user-details/${encodedUrl}`);
                                }}
                              >
                                <i className="bi bi-eye"></i>
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>
                
                {/* Pagination Controls */}
                <div className="d-flex justify-content-center mt-4">
                  <Pagination>{paginationItems}</Pagination>
                </div>
              </>
            ) : (
              <Alert variant="info">No users found in this batch.</Alert>
            )}
          </Card.Body>
        </Card>
      </Container>
    </>
  );
};

export default BatchDetails;