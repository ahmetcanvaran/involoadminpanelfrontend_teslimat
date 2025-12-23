import React from 'react';
import { Navbar, Nav, Container, NavDropdown, Button } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Navigation = () => {
  const { user, logout, isAdmin, isLabeler } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg" className="mb-4">
      <Container>
        <Navbar.Brand as={Link} to="/dashboard" className="d-flex align-items-center">
          <img
            src="/images/logo.png"
            alt="Involo"
            className="me-2"
          />
          Involo
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto">
            {isLabeler && (
              <>
                <Nav.Link as={Link} to="/submit-url">
                  <i className="bi bi-plus-circle me-1"></i>
                  Submit URL
                </Nav.Link>
              </>
            )}
            
            {isAdmin && (
              <>
                <Nav.Link as={Link} to="/pending-approvals">
                  <i className="bi bi-clock-history me-1"></i>
                  Pending Approvals
                </Nav.Link>
                <Nav.Link as={Link} to="/manage-dataset">
                  <i className="bi bi-gear me-1"></i>
                  Manage Dataset
                </Nav.Link>
                <Nav.Link as={Link} to="/gpt-prompt-management">
                  <i className="bi bi-chat-dots me-1"></i>
                  GPTPrompt Yönetimi
                </Nav.Link>
                <Nav.Link as={Link} to="/instagram-analyzer">
                  <i className="bi bi-instagram me-1"></i>
                  Instagram Analyzer
                </Nav.Link>
                <Nav.Link as={Link} to="/users-management">
                  <i className="bi bi-person-gear me-1"></i>
                  Users Management
                </Nav.Link>
              </>
            )}
          </Nav>
          
          <Nav>
            <NavDropdown 
              title={
                <>
                  <i className="bi bi-person-circle me-1"></i>
                  {user?.username || 'User'}
                </>
              } 
              id="user-dropdown"
              align="end"
            >
              <NavDropdown.Item disabled>
                <small className="text-muted">
                  Role: {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)}
                </small>
              </NavDropdown.Item>
              <NavDropdown.Divider />
              <NavDropdown.Item as={Link} to="/profile">
                <i className="bi bi-person me-1"></i>
                My Profile
              </NavDropdown.Item>
              <NavDropdown.Divider />
              <NavDropdown.Item onClick={handleLogout}>
                <i className="bi bi-box-arrow-right me-1"></i>
                Logout
              </NavDropdown.Item>
            </NavDropdown>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default Navigation;