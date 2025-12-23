import React, { useState } from 'react';
import { Card, Row, Col, Table, Badge, Button } from 'react-bootstrap';

const ProfileTab = ({ profileData, metadata, decodedIgUrl }) => {
  const [imageError, setImageError] = useState(false);

  // Helper function to format numbers
  const formatNumber = (num) => {
    if (num === null || num === undefined) return 'N/A';
    return num.toLocaleString();
  };

  // Helper function to safely render values (handles objects, arrays, etc.)
  const safeRender = (value) => {
    try {
      if (value === null || value === undefined) return 'N/A';
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return value.toString();
      }
      if (typeof value === 'object') {
        // Handle arrays
        if (Array.isArray(value)) {
          if (value.length === 0) return 'N/A';
          // If array contains primitives, join them
          if (value.every(item => typeof item !== 'object')) {
            return value.join(', ');
          }
          // If array contains objects, show count
          return `${value.length} items`;
        }
        // Handle objects - try to extract meaningful data
        if (value.name && typeof value.name === 'string') return value.name;
        if (value.slug && typeof value.slug === 'string') return value.slug;
        if (value.id && (typeof value.id === 'string' || typeof value.id === 'number')) {
          return value.id.toString();
        }
        // If it's a complex object, don't try to render it directly
        console.warn('Complex object detected:', value);
        return '[Complex data]';
      }
      return value.toString();
    } catch (error) {
      console.error('Error in safeRender:', error, 'Value:', value);
      return '[Error rendering data]';
    }
  };

  if (!profileData) {
    return (
      <Card>
        <Card.Body>
          <p>No profile data available</p>
        </Card.Body>
      </Card>
    );
  }

  return (
    <Card>
      <Card.Body>
        <Row>
          <Col md={4} className="text-center mb-3">
            {/* Profile Image with Error Handling */}
            <div className="position-relative d-inline-block">
              {profileData.profile_image_link && !imageError ? (
                <img
                  src={profileData.profile_image_link}
                  alt="Profile"
                  className="rounded-circle mb-3"
                  style={{ width: '150px', height: '150px', objectFit: 'cover' }}
                  onError={() => {
                    setImageError(true);
                  }}
                  onLoad={() => {
                    setImageError(false);
                  }}
                />
              ) : (
                <div
                  className="rounded-circle mb-3 d-flex align-items-center justify-content-center bg-light border"
                  style={{ width: '150px', height: '150px' }}
                >
                  <i className="bi bi-person-circle" style={{ fontSize: '4rem', color: '#6c757d' }}></i>
                </div>
              )}
              {/* Instagram verification badge */}
              {profileData.is_verified && (
                <i 
                  className="bi bi-patch-check-fill text-primary position-absolute" 
                  style={{ 
                    bottom: '20px', 
                    right: '10px', 
                    fontSize: '1.5rem',
                    backgroundColor: 'white',
                    borderRadius: '50%',
                    padding: '2px'
                  }}
                ></i>
              )}
            </div>
            <h4>
              {safeRender(profileData.full_name || profileData.profile_name)}
            </h4>
            <h6 className="text-muted">@{safeRender(profileData.account)}</h6>
            {profileData.biography && (
              <p className="mt-3 text-muted" style={{ fontSize: '0.95rem' }}>
                {safeRender(profileData.biography)}
              </p>
            )}
            {/* Direct Instagram Link */}
            <div className="mt-2">
              <a 
                href={decodedIgUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="btn btn-outline-primary btn-sm"
              >
                <i className="bi bi-instagram me-1"></i>
                View on Instagram
              </a>
            </div>
          </Col>
          
          <Col md={8}>
            <Row className="mb-4">
              <Col md={4} className="text-center">
                <h3 className="text-primary">{formatNumber(profileData.followers)}</h3>
                <p className="mb-0">Followers</p>
              </Col>
              <Col md={4} className="text-center">
                <h3 className="text-success">{formatNumber(profileData.following)}</h3>
                <p className="mb-0">Following</p>
              </Col>
              <Col md={4} className="text-center">
                <h3 className="text-info">{formatNumber(profileData.posts_count)}</h3>
                <p className="mb-0">Posts</p>
              </Col>
            </Row>

            <Table responsive striped bordered size="sm">
              <tbody>
                <tr>
                  <td><strong>Account Type</strong></td>
                  <td>
                    {profileData.is_business_account
                      ? 'Business'
                      : profileData.is_professional_account
                      ? 'Professional'
                      : 'Personal'}
                  </td>
                </tr>
                <tr>
                  <td><strong>Private Account</strong></td>
                  <td>
                    {profileData.is_private ? (
                      <Badge bg="warning">Yes</Badge>
                    ) : (
                      <Badge bg="success">No</Badge>
                    )}
                  </td>
                </tr>
                {profileData.business_category_name && (
                  <tr>
                    <td><strong>Business Category</strong></td>
                    <td>{safeRender(profileData.business_category_name)}</td>
                  </tr>
                )}
                {profileData.business_address && (
                  <tr>
                    <td><strong>Business Address</strong></td>
                    <td>{safeRender(profileData.business_address)}</td>
                  </tr>
                )}
                {profileData.email_address && (
                  <tr>
                    <td><strong>Email Address</strong></td>
                    <td>{safeRender(profileData.email_address)}</td>
                  </tr>
                )}
                <tr>
                  <td><strong>Highlights Count</strong></td>
                  <td>{profileData.highlights_count || 0}</td>
                </tr>
                {profileData.avg_engagement !== undefined && (
                  <tr>
                    <td><strong>Average Engagement</strong></td>
                    <td>{profileData.avg_engagement}%</td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Col>
        </Row>
      </Card.Body>
    </Card>
  );
};

export default ProfileTab;