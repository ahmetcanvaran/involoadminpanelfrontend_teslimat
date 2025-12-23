import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Card, 
  Table, 
  Badge, 
  Button, 
  Alert, 
  Row, 
  Col, 
  Form, 
  Pagination, 
  Spinner,
  InputGroup
} from 'react-bootstrap';
import { datasetAPI, temporaryUrlsAPI } from '../../../services/api';
import EditUserModal from '../modals/EditUserModal';

const UsersTab = ({ setMessage }) => {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterSubcategory, setFilterSubcategory] = useState('');
  const [filterDownloaded, setFilterDownloaded] = useState('');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editFormData, setEditFormData] = useState({
    category: '',
    subcategory: ''
  });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(50);
  const [downloading, setDownloading] = useState(false);
  
  // Category statistics (from first page load without filters)
  const [categoryStats, setCategoryStats] = useState(null);
  
  // Categories state - now dynamic
  const [categories, setCategories] = useState({});
  const [categoriesLoading, setCategoriesLoading] = useState(true);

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
  const formatDate = (dateString) => {
    const parsedDate = parseCustomDate(dateString);
    if (!parsedDate) return '-';
    
    try {
      return parsedDate.toLocaleDateString();
    } catch (error) {
      return '-';
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [currentPage, itemsPerPage, filterCategory, filterSubcategory, filterDownloaded]);

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const response = await temporaryUrlsAPI.getCategories();
      
      if (response.status === 'success') {
        setCategories(response.data.categories || {});
      } else {
        console.error('Failed to fetch categories:', response.message);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      const params = {
        page: currentPage,
        per_page: itemsPerPage
      };
      
      // Add filters if set
      if (filterCategory) params.category = filterCategory;
      if (filterSubcategory) params.subcategory = filterSubcategory;
      if (filterDownloaded !== '') params.downloaded = filterDownloaded === 'true';
      
      const response = await datasetAPI.getMetadataUsers(params);
      
      setUsers(response.users || []);
      setTotalPages(response.pagination?.total_pages || 1);
      setTotalUsers(response.pagination?.total_users || 0);
      
      // Store category statistics if available (only on first page without filters)
      if (currentPage === 1 && !filterCategory && !filterSubcategory && filterDownloaded === '' && response.category_statistics) {
        setCategoryStats(response.category_statistics);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
      setMessage({ type: 'danger', text: 'Failed to load users' });
    } finally {
      setLoading(false);
    }
  };

  // Client-side search filtering
  const filteredUsers = users.filter(user => {
    return !searchTerm || 
      user.ig_url.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleEdit = (user) => {
    setEditingUser(user);
    setEditFormData({
      category: user.category || '',
      subcategory: user.subcategory || ''
    });
    setShowEditModal(true);
  };

  const handleEditSubmit = async () => {
    try {
      await datasetAPI.deleteUser(editingUser.ig_url);
      await datasetAPI.addUser({
        ig_url: editingUser.ig_url,
        category: editFormData.category,
        subcategory: editFormData.subcategory
      });

      setMessage({ type: 'success', text: 'User category updated successfully!' });
      setShowEditModal(false);
      
      // Refresh current page
      fetchUsers();
    } catch (err) {
      console.error('Error updating user:', err);
      setMessage({ type: 'danger', text: 'Failed to update user category' });
    }
  };

  const handleDelete = async (ig_url) => {
    if (!window.confirm('Are you sure you want to delete this user from the dataset?')) {
      return;
    }

    try {
      await datasetAPI.deleteUser(ig_url);
      setMessage({ type: 'success', text: 'User deleted successfully!' });
      
      // Refresh current page
      fetchUsers();
    } catch (err) {
      console.error('Error deleting user:', err);
      setMessage({ type: 'danger', text: 'Failed to delete user' });
    }
  };

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
    setSearchTerm(''); // Clear search when changing pages
  };

  const handleItemsPerPageChange = (e) => {
    setItemsPerPage(parseInt(e.target.value));
    setCurrentPage(1); // Reset to first page
  };

  const handleFilterChange = (filterType, value) => {
    switch (filterType) {
      case 'category':
        setFilterCategory(value);
        setFilterSubcategory(''); // Reset subcategory when category changes
        break;
      case 'subcategory':
        setFilterSubcategory(value);
        break;
      case 'downloaded':
        setFilterDownloaded(value);
        break;
    }
    setCurrentPage(1); // Reset to first page when filters change
  };

  // Download users as CSV
  const handleDownloadUsers = () => {
    try {
      setDownloading(true);
      
      // Prepare CSV headers
      const headers = ['Instagram URL', 'Category', 'Subcategory', 'Downloaded', 'Downloaded At', 'Batch ID'];
      
      // Prepare CSV rows
      const rows = filteredUsers.map(user => [
        user.ig_url || '',
        user.category || 'N/A',
        user.subcategory || 'N/A',
        user.downloaded ? 'Yes' : 'No',
        user.downloaded_at ? formatDate(user.downloaded_at) : '',
        user.downloaded_batch_id || ''
      ]);
      
      // Combine headers and rows
      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => {
          // Escape cells that contain commas or quotes
          const cellStr = String(cell);
          if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n')) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        }).join(','))
      ].join('\n');
      
      // Create blob and download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `dataset_users_${filterCategory || 'all'}_${timestamp}.csv`;
      
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      
      setMessage({ 
        type: 'success', 
        text: `Downloaded ${filteredUsers.length} users as ${filename}` 
      });
    } catch (err) {
      console.error('Error downloading users:', err);
      setMessage({ 
        type: 'danger', 
        text: 'Failed to download users list' 
      });
    } finally {
      setDownloading(false);
    }
  };

  // Generate pagination items
  const paginationItems = [];
  if (totalPages > 0) {
    // First page
    paginationItems.push(
      <Pagination.First 
        key="first" 
        onClick={() => handlePageChange(1)}
        disabled={currentPage === 1}
      />
    );
    
    // Previous page
    paginationItems.push(
      <Pagination.Prev 
        key="prev" 
        onClick={() => handlePageChange(currentPage - 1)}
        disabled={currentPage === 1}
      />
    );
    
    // Page numbers
    let startPage = Math.max(1, currentPage - 2);
    let endPage = Math.min(totalPages, startPage + 4);
    
    if (endPage - startPage < 4) {
      startPage = Math.max(1, endPage - 4);
    }
    
    for (let i = startPage; i <= endPage; i++) {
      paginationItems.push(
        <Pagination.Item 
          key={i} 
          active={i === currentPage}
          onClick={() => handlePageChange(i)}
        >
          {i}
        </Pagination.Item>
      );
    }
    
    // Next page
    paginationItems.push(
      <Pagination.Next 
        key="next" 
        onClick={() => handlePageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
      />
    );
    
    // Last page
    paginationItems.push(
      <Pagination.Last 
        key="last" 
        onClick={() => handlePageChange(totalPages)}
        disabled={currentPage === totalPages}
      />
    );
  }

  const subcategories = filterCategory ? categories[filterCategory] || [] : [];

  return (
    <>
      <Card>
        <Card.Header>
          <div className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">Dataset Users</h5>
            <div className="d-flex align-items-center gap-2">
              <Button 
                variant="outline-primary" 
                size="sm"
                onClick={handleDownloadUsers}
                disabled={downloading || filteredUsers.length === 0}
                title={`Download ${filteredUsers.length} users on current page as CSV`}
              >
                {downloading ? (
                  <>
                    <Spinner size="sm" className="me-2" />
                    Downloading...
                  </>
                ) : (
                  <>
                    <i className="bi bi-download me-2"></i>
                    Download ({filteredUsers.length})
                  </>
                )}
              </Button>
              <Badge bg="primary">{totalUsers} total users</Badge>
              <Badge bg="secondary">Page {currentPage} of {totalPages}</Badge>
            </div>
          </div>
        </Card.Header>
        <Card.Body>
          {/* Filters and Controls */}
          <Row className="mb-3 users-tab-controls">
            <Col md={3}>
              <InputGroup>
                <InputGroup.Text>
                  <i className="bi bi-search"></i>
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Search in current page..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </InputGroup>
            </Col>
            <Col md={2}>
              <Form.Select
                value={filterCategory}
                onChange={(e) => handleFilterChange('category', e.target.value)}
                disabled={categoriesLoading}
              >
                <option value="">All Categories</option>
                {!categoriesLoading && Object.keys(categories).map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Select
                value={filterSubcategory}
                onChange={(e) => handleFilterChange('subcategory', e.target.value)}
                disabled={!filterCategory || categoriesLoading}
              >
                <option value="">All Subcategories</option>
                {subcategories.map(subcategory => (
                  <option key={subcategory} value={subcategory}>
                    {subcategory}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col md={2}>
              <Form.Select
                value={filterDownloaded}
                onChange={(e) => handleFilterChange('downloaded', e.target.value)}
              >
                <option value="">All Users</option>
                <option value="true">Downloaded</option>
                <option value="false">Not Downloaded</option>
              </Form.Select>
            </Col>
            <Col md={3}>
              <Form.Select
                value={itemsPerPage}
                onChange={handleItemsPerPageChange}
                title="Items per page - larger values may take longer to load"
              >
                <option value="20">20 per page</option>
                <option value="50">50 per page</option>
                <option value="100">100 per page</option>
                <option value="200">200 per page</option>
                <option value="500">500 per page</option>
                <option value="1000">1000 per page</option>
                <option value="2000">2000 per page</option>
              </Form.Select>
            </Col>
          </Row>

          {/* Active filters display */}
          {(filterCategory || filterSubcategory || filterDownloaded !== '') && (
            <Alert variant="info" className="py-2">
              <small>
                <strong>Active filters:</strong>
                {filterCategory && ` Category: ${filterCategory}`}
                {filterSubcategory && ` | Subcategory: ${filterSubcategory}`}
                {filterDownloaded !== '' && ` | Downloaded: ${filterDownloaded === 'true' ? 'Yes' : 'No'}`}
              </small>
            </Alert>
          )}
          
          {/* Large page size warning */}
          {itemsPerPage >= 1000 && (
            <Alert variant="warning" className="py-2">
              <small>
                <i className="bi bi-exclamation-triangle me-2"></i>
                <strong>Note:</strong> Loading {itemsPerPage} items per page may take longer. The download button will export all {filteredUsers.length} filtered users on the current page as CSV.
              </small>
            </Alert>
          )}

          {/* Category Statistics (shown only on first page without filters) */}
          {categoryStats && currentPage === 1 && !filterCategory && !filterSubcategory && filterDownloaded === '' && (
            <Alert variant="light" className="mb-3">
              <h6 className="mb-2">Category Distribution:</h6>
              <Row>
                {Object.entries(categoryStats).slice(0, 6).map(([category, stats]) => (
                  <Col md={4} key={category} className="mb-2">
                    <small>
                      <strong>{category}:</strong> {stats.count} users
                      ({stats.downloaded} downloaded)
                    </small>
                  </Col>
                ))}
              </Row>
              {Object.keys(categoryStats).length > 6 && (
                <small className="text-muted">...and {Object.keys(categoryStats).length - 6} more categories</small>
              )}
            </Alert>
          )}

          {loading ? (
            <div className="text-center py-4">
              <Spinner animation="border" />
              <p className="mt-2">Loading users...</p>
            </div>
          ) : (
            <>
              <div className="table-responsive">
                <Table responsive striped hover>
                  <thead>
                    <tr>
                      <th>Instagram URL</th>
                      <th>Category</th>
                      <th>Subcategory</th>
                      <th>Downloaded</th>
                      <th>Downloaded At</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user, index) => (
                      <tr key={`${currentPage}-${index}`}>
                        <td>
                          <span 
                            style={{ cursor: 'pointer', color: '#0066cc', textDecoration: 'underline' }}
                            onClick={() => {
                              navigate(`/user-details/${encodeURIComponent(user.ig_url)}`);
                            }}
                          >
                            {user.ig_url}
                          </span>
                        </td>
                        <td>
                          <Badge bg="info" className="badge-category">
                            {user.category || 'N/A'}
                          </Badge>
                        </td>
                        <td>{user.subcategory || 'N/A'}</td>
                        <td>
                          {user.downloaded ? (
                            <Badge bg="success">Yes</Badge>
                          ) : (
                            <Badge bg="secondary">No</Badge>
                          )}
                        </td>
                        <td>{formatDate(user.downloaded_at)}</td>
                        <td>
                          <div className="action-buttons">
                            <Button
                              variant="outline-primary"
                              size="sm"
                              onClick={() => handleEdit(user)}
                            >
                              <i className="bi bi-pencil"></i>
                            </Button>
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => handleDelete(user.ig_url)}
                            >
                              <i className="bi bi-trash"></i>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
                {filteredUsers.length === 0 && (
                  <div className="text-center py-3">
                    <p className="text-muted mb-0">
                      {searchTerm ? 'No users found matching your search' : 'No users found'}
                    </p>
                  </div>
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="d-flex justify-content-center mt-3">
                  <Pagination>{paginationItems}</Pagination>
                </div>
              )}
            </>
          )}
        </Card.Body>
      </Card>

      <EditUserModal
        show={showEditModal}
        onHide={() => setShowEditModal(false)}
        editingUser={editingUser}
        editFormData={editFormData}
        setEditFormData={setEditFormData}
        onSubmit={handleEditSubmit}
        categories={categories}
      />
    </>
  );
};

export default UsersTab;