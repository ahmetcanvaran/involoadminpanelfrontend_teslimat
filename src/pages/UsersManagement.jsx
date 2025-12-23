import React, { useState, useEffect } from 'react';
import { 
  Container, 
  Card, 
  Table, 
  Button, 
  Badge, 
  Alert, 
  Spinner, 
  Modal, 
  Form, 
  Row, 
  Col,
  InputGroup,
  Dropdown,
  DropdownButton
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { useAuth } from '../contexts/AuthContext';
import { userAPI } from '../services/api';

const UsersManagement = () => {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';
  
  // State management
  const [users, setUsers] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Filter and search state
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState('');
  
  // Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showToggleStatusModal, setShowToggleStatusModal] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [userToToggle, setUserToToggle] = useState(null);
  const [creating, setCreating] = useState(false);
  const [hardDelete, setHardDelete] = useState(false);
  
  // Form state for new user
  const [newUserData, setNewUserData] = useState({
    username: '',
    email: '',
    password: '',
    full_name: '',
    role: 'labeler'
  });

  // Available roles based on current user's role
  const availableRoles = isSuperAdmin 
    ? [
        { value: 'super_admin', label: 'Super Admin', variant: 'danger' },
        { value: 'admin', label: 'Admin', variant: 'primary' },
        { value: 'labeler', label: 'Labeler', variant: 'info' },
        { value: 'influencer_creator', label: 'Influencer/Creator', variant: 'success' }
      ]
    : [
        { value: 'labeler', label: 'Labeler', variant: 'info' }
      ];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch all users
      const usersResponse = await userAPI.getAllUsers();
      setUsers(usersResponse.users || []);
      
      // Fetch statistics
      const statsResponse = await userAPI.getStatistics();
      setStatistics(statsResponse.statistics);
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    
    try {
      await userAPI.createUser(newUserData);
      setMessage({ 
        type: 'success', 
        text: `${getRoleLabel(newUserData.role)} created successfully!` 
      });
      setShowCreateModal(false);
      
      // Reset form
      setNewUserData({
        username: '',
        email: '',
        password: '',
        full_name: '',
        role: 'labeler'
      });
      
      // Refresh data
      fetchData();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to create user';
      setError(errorMessage);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!userToDelete) return;

    try {
      await userAPI.deleteUser(userToDelete.user_id, true); // Always hard delete from this modal
      setMessage({
        type: 'success',
        text: `User "${userToDelete.username}" permanently deleted successfully!`
      });
      setShowDeleteModal(false);
      setUserToDelete(null);

      // Refresh data
      fetchData();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to delete user';
      setMessage({ type: 'danger', text: errorMessage });
    }
  };

  const handleToggleUserStatus = async () => {
    if (!userToToggle) return;

    try {
      if (userToToggle.active_status) {
        // Deactivate user (soft delete)
        await userAPI.deactivateUser(userToToggle.user_id);
        setMessage({
          type: 'success',
          text: `User "${userToToggle.username}" deactivated successfully!`
        });
      } else {
        // Reactivate user
        await userAPI.reactivateUser(userToToggle.user_id);
        setMessage({
          type: 'success',
          text: `User "${userToToggle.username}" reactivated successfully!`
        });
      }
      setShowToggleStatusModal(false);
      setUserToToggle(null);

      // Refresh data
      fetchData();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to update user status';
      setMessage({ type: 'danger', text: errorMessage });
    }
  };

  const canDeleteUser = (targetUser) => {
    if (isSuperAdmin) return true;
    // Admin can only delete labelers
    return user?.role === 'admin' && targetUser.role === 'labeler';
  };

  const getRoleLabel = (role) => {
    const roleMap = {
      'super_admin': 'Super Admin',
      'admin': 'Admin',
      'labeler': 'Labeler',
      'influencer_creator': 'Influencer/Creator'
    };
    return roleMap[role] || role;
  };

  const getRoleBadgeVariant = (role) => {
    const variantMap = {
      'super_admin': 'danger',
      'admin': 'primary',
      'labeler': 'info',
      'influencer_creator': 'success'
    };
    return variantMap[role] || 'secondary';
  };

  const getStatusBadge = (active) => {
    return active ? (
      <Badge bg="success">Active</Badge>
    ) : (
      <Badge bg="secondary">Inactive</Badge>
    );
  };

  // Filter users based on search and role filter
  const filteredUsers = users.filter(user => {
    const matchesSearch = !searchTerm || 
      user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.full_name.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = !filterRole || user.role === filterRole;
    
    return matchesSearch && matchesRole;
  });

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="loading-container">
          <Spinner animation="border" />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <Container>
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>
            <i className="bi bi-person-gear me-2"></i>
            Users Management
          </h1>
          <Button 
            variant="primary" 
            onClick={() => setShowCreateModal(true)}
          >
            <i className="bi bi-person-plus me-2"></i>
            Create User
          </Button>
        </div>

        {error && <Alert variant="danger">{error}</Alert>}
        {message.text && (
          <Alert 
            variant={message.type} 
            dismissible 
            onClose={() => setMessage({ type: '', text: '' })}
          >
            {message.text}
          </Alert>
        )}

        {/* Statistics Cards */}
        {statistics && (
          <Row className="mb-4">
            <Col md={3}>
              <Card className="stat-card">
                <Card.Body className="text-center">
                  <h5 className="text-muted">Total Users</h5>
                  <h2 className="mb-0">{statistics.total_users}</h2>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="stat-card">
                <Card.Body className="text-center">
                  <h5 className="text-muted">Active Users</h5>
                  <h2 className="mb-0 text-success">{statistics.active_users}</h2>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="stat-card">
                <Card.Body className="text-center">
                  <h5 className="text-muted">Admins</h5>
                  <h2 className="mb-0 text-primary">
                    {(statistics.users_by_role?.admin || 0) + (statistics.users_by_role?.super_admin || 0)}
                  </h2>
                </Card.Body>
              </Card>
            </Col>
            <Col md={3}>
              <Card className="stat-card">
                <Card.Body className="text-center">
                  <h5 className="text-muted">Labelers</h5>
                  <h2 className="mb-0 text-info">{statistics.users_by_role?.labeler || 0}</h2>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        )}

        {/* Users Table */}
        <Card>
          <Card.Header>
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">All Users</h5>
              <div className="d-flex gap-2">
                <InputGroup style={{ width: '300px' }}>
                  <InputGroup.Text>
                    <i className="bi bi-search"></i>
                  </InputGroup.Text>
                  <Form.Control
                    type="text"
                    placeholder="Search users..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </InputGroup>
                <DropdownButton
                  variant="outline-secondary"
                  title={filterRole ? getRoleLabel(filterRole) : 'All Roles'}
                >
                  <Dropdown.Item onClick={() => setFilterRole('')}>
                    All Roles
                  </Dropdown.Item>
                  <Dropdown.Divider />
                  {availableRoles.map(role => (
                    <Dropdown.Item 
                      key={role.value}
                      onClick={() => setFilterRole(role.value)}
                    >
                      {role.label}
                    </Dropdown.Item>
                  ))}
                </DropdownButton>
              </div>
            </div>
          </Card.Header>
          <Card.Body className="p-0">
            <div className="table-responsive">
              <Table responsive striped hover className="mb-0">
                <thead>
                  <tr>
                    <th>Username</th>
                    <th>Full Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created At</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((user) => (
                    <tr key={user.user_id}>
                      <td>{user.username}</td>
                      <td>{user.full_name}</td>
                      <td>{user.email}</td>
                      <td>
                        <Badge bg={getRoleBadgeVariant(user.role)}>
                          {getRoleLabel(user.role)}
                        </Badge>
                      </td>
                      <td>{getStatusBadge(user.active_status)}</td>
                      <td>
                        <small className="text-muted">
                          {new Date(user.created_at).toLocaleDateString()}
                        </small>
                      </td>
                      <td>
                        <div className="d-flex gap-2">
                          {canDeleteUser(user) && (
                            <>
                              {/* Activate/Deactivate Button */}
                              <Button
                                variant={user.active_status ? "outline-warning" : "outline-success"}
                                size="sm"
                                onClick={() => {
                                  setUserToToggle(user);
                                  setShowToggleStatusModal(true);
                                }}
                                title={user.active_status ? "Deactivate User" : "Activate User"}
                              >
                                <i className={user.active_status ? "bi bi-pause-circle" : "bi bi-play-circle"}></i>
                              </Button>

                              {/* Hard Delete Button - Super Admin Only */}
                              {isSuperAdmin && (
                                <Button
                                  variant="outline-danger"
                                  size="sm"
                                  onClick={() => {
                                    setUserToDelete(user);
                                    setShowDeleteModal(true);
                                  }}
                                  title="Permanently Delete User"
                                >
                                  <i className="bi bi-trash"></i>
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              
              {filteredUsers.length === 0 && (
                <div className="text-center py-3">
                  <p className="text-muted mb-0">No users found</p>
                </div>
              )}
            </div>
          </Card.Body>
        </Card>

        {/* Create User Modal */}
        <Modal show={showCreateModal} onHide={() => setShowCreateModal(false)} size="lg">
          <Modal.Header closeButton>
            <Modal.Title>Create New User</Modal.Title>
          </Modal.Header>
          <Form onSubmit={handleCreateUser}>
            <Modal.Body>
              {error && <Alert variant="danger">{error}</Alert>}
              
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Username <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="text"
                      value={newUserData.username}
                      onChange={(e) => setNewUserData({...newUserData, username: e.target.value})}
                      required
                      minLength={3}
                      maxLength={50}
                      pattern="[a-zA-Z0-9_]+"
                      placeholder="alphanumeric and underscore only"
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Email <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="email"
                      value={newUserData.email}
                      onChange={(e) => setNewUserData({...newUserData, email: e.target.value})}
                      required
                      placeholder="user@example.com"
                    />
                  </Form.Group>
                </Col>
              </Row>
              
              <Row>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Full Name <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="text"
                      value={newUserData.full_name}
                      onChange={(e) => setNewUserData({...newUserData, full_name: e.target.value})}
                      required
                      minLength={2}
                      maxLength={100}
                    />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-3">
                    <Form.Label>Password <span className="text-danger">*</span></Form.Label>
                    <Form.Control
                      type="password"
                      value={newUserData.password}
                      onChange={(e) => setNewUserData({...newUserData, password: e.target.value})}
                      required
                      minLength={8}
                      placeholder="Min 8 chars, uppercase, lowercase, number"
                    />
                    <Form.Text className="text-muted">
                      Must include uppercase, lowercase, and number
                    </Form.Text>
                  </Form.Group>
                </Col>
              </Row>
              
              <Form.Group className="mb-3">
                <Form.Label>Role <span className="text-danger">*</span></Form.Label>
                <Form.Select
                  value={newUserData.role}
                  onChange={(e) => setNewUserData({...newUserData, role: e.target.value})}
                  required
                >
                  {availableRoles.map(role => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </Form.Select>
                {!isSuperAdmin && (
                  <Form.Text className="text-muted">
                    As an Admin, you can only create Labeler accounts
                  </Form.Text>
                )}
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={creating}>
                {creating ? (
                  <>
                    <Spinner size="sm" className="me-2" />
                    Creating...
                  </>
                ) : (
                  'Create User'
                )}
              </Button>
            </Modal.Footer>
          </Form>
        </Modal>

        {/* Toggle Status Confirmation Modal */}
        <Modal show={showToggleStatusModal} onHide={() => setShowToggleStatusModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>
              {userToToggle?.active_status ? 'Deactivate User' : 'Activate User'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Alert variant={userToToggle?.active_status ? 'warning' : 'info'}>
              <i className={`bi ${userToToggle?.active_status ? 'bi-exclamation-triangle' : 'bi-info-circle'} me-2`}></i>
              Are you sure you want to {userToToggle?.active_status ? 'deactivate' : 'activate'} user{' '}
              <strong>{userToToggle?.username}</strong>?
            </Alert>

            {userToToggle?.active_status ? (
              <div>
                <p><strong>Deactivating will:</strong></p>
                <ul>
                  <li>Set the user's status to inactive</li>
                  <li>Prevent the user from logging in</li>
                  <li>Preserve all user data</li>
                  <li>Allow reactivation later</li>
                </ul>
              </div>
            ) : (
              <div>
                <p><strong>Activating will:</strong></p>
                <ul>
                  <li>Set the user's status to active</li>
                  <li>Restore login capabilities</li>
                  <li>Restore all user access</li>
                </ul>
              </div>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowToggleStatusModal(false)}>
              Cancel
            </Button>
            <Button
              variant={userToToggle?.active_status ? 'warning' : 'success'}
              onClick={handleToggleUserStatus}
            >
              {userToToggle?.active_status ? 'Deactivate User' : 'Activate User'}
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Hard Delete Confirmation Modal */}
        <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)}>
          <Modal.Header closeButton>
            <Modal.Title>Confirm Hard Delete</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Alert variant="danger">
              <i className="bi bi-exclamation-octagon me-2"></i>
              <strong>Warning:</strong> You are about to permanently delete user{' '}
              <strong>{userToDelete?.username}</strong>!
            </Alert>

            <Alert variant="danger">
              <strong>This will permanently remove all user data including:</strong>
              <ul className="mb-0 mt-2">
                <li>Profile information</li>
                <li>OAuth tokens</li>
                <li>Analysis results</li>
                <li>Session history</li>
                <li>Performance metrics</li>
              </ul>
              <div className="mt-2">
                <strong>This action CANNOT be undone!</strong>
              </div>
            </Alert>

            <p className="text-muted mb-0">
              <i className="bi bi-info-circle me-2"></i>
              If you want to temporarily disable this user, use the Deactivate button instead.
            </p>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteUser}>
              Permanently Delete User
            </Button>
          </Modal.Footer>
        </Modal>
      </Container>
    </>
  );
};

export default UsersManagement;