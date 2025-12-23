import React, { useState } from 'react';
import { Card, Table, Badge, Button, Form, Row, Col, Alert } from 'react-bootstrap';

const PostsTab = ({ posts }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [filterType, setFilterType] = useState('all');

  // Helper function to format date
  const formatDateTime = (dateString) => {
    if (!dateString) return 'Never';
    try {
      // Handle DD/MM/YYYY HH:MM:ss format
      const regex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{1,2}):(\d{1,2})$/;
      const match = dateString.match(regex);
      
      if (match) {
        const [, day, month, year, hour, minute, second] = match;
        const date = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 
                             parseInt(hour), parseInt(minute), parseInt(second));
        return date.toLocaleString();
      }
      
      return new Date(dateString).toLocaleString();
    } catch {
      return dateString;
    }
  };

  // Helper function to format numbers
  const formatNumber = (num) => {
    if (num === null || num === undefined) return 'N/A';
    return num.toLocaleString();
  };

  // Helper function to safely render values
  const safeRender = (value) => {
    try {
      if (value === null || value === undefined) return 'N/A';
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return value.toString();
      }
      if (typeof value === 'object') {
        if (Array.isArray(value)) {
          if (value.length === 0) return 'N/A';
          if (value.every(item => typeof item !== 'object')) {
            return value.join(', ');
          }
          return `${value.length} items`;
        }
        if (value.name && typeof value.name === 'string') return value.name;
        if (value.slug && typeof value.slug === 'string') return value.slug;
        if (value.id && (typeof value.id === 'string' || typeof value.id === 'number')) {
          return value.id.toString();
        }
        console.warn('Complex object detected:', value);
        return '[Complex data]';
      }
      return value.toString();
    } catch (error) {
      console.error('Error in safeRender:', error, 'Value:', value);
      return '[Error rendering data]';
    }
  };

  if (!posts || posts.length === 0) {
    return (
      <Card>
        <Card.Body>
          <Alert variant="info">
            <i className="bi bi-info-circle me-2"></i>
            No posts available for this user.
          </Alert>
        </Card.Body>
      </Card>
    );
  }

  // Filter posts
  let filteredPosts = [...posts];
  
  // Apply content type filter
  if (filterType !== 'all') {
    filteredPosts = filteredPosts.filter(post => {
      const contentType = post.content_type || 'image';
      return filterType === 'video' ? contentType === 'video' : contentType !== 'video';
    });
  }

  // Apply search filter
  if (searchTerm) {
    filteredPosts = filteredPosts.filter(post => {
      const caption = (post.caption || '').toLowerCase();
      const location = (post.location || '').toLowerCase();
      const hashtags = (post.post_hashtags || []).join(' ').toLowerCase();
      const search = searchTerm.toLowerCase();
      
      return caption.includes(search) || 
             location.includes(search) || 
             hashtags.includes(search);
    });
  }

  // Sort posts
  filteredPosts.sort((a, b) => {
    let comparison = 0;
    
    switch (sortBy) {
      case 'date':
        comparison = new Date(b.datetime || 0) - new Date(a.datetime || 0);
        break;
      case 'likes':
        comparison = (b.likes || 0) - (a.likes || 0);
        break;
      case 'comments':
        comparison = (b.comments || 0) - (a.comments || 0);
        break;
      case 'engagement':
        const engagementA = (a.likes || 0) + (a.comments || 0);
        const engagementB = (b.likes || 0) + (b.comments || 0);
        comparison = engagementB - engagementA;
        break;
      default:
        comparison = 0;
    }
    
    return sortOrder === 'desc' ? comparison : -comparison;
  });

  // Calculate statistics
  const totalLikes = filteredPosts.reduce((sum, post) => sum + (post.likes || 0), 0);
  const totalComments = filteredPosts.reduce((sum, post) => sum + (post.comments || 0), 0);
  const avgLikes = filteredPosts.length > 0 ? Math.round(totalLikes / filteredPosts.length) : 0;
  const avgComments = filteredPosts.length > 0 ? Math.round(totalComments / filteredPosts.length) : 0;

  return (
    <Card>
      <Card.Header>
        <Row className="align-items-center">
          <Col md={6}>
            <h6 className="mb-0">Posts ({filteredPosts.length} of {posts.length})</h6>
          </Col>
          <Col md={6}>
            <div className="d-flex gap-2 justify-content-end">
              <Badge bg="primary">Total Likes: {formatNumber(totalLikes)}</Badge>
              <Badge bg="success">Total Comments: {formatNumber(totalComments)}</Badge>
              <Badge bg="info">Avg Likes: {formatNumber(avgLikes)}</Badge>
              <Badge bg="warning">Avg Comments: {formatNumber(avgComments)}</Badge>
            </div>
          </Col>
        </Row>
      </Card.Header>
      <Card.Body>
        {/* Filters and Controls */}
        <Row className="mb-3">
          <Col md={3}>
            <Form.Control
              type="text"
              placeholder="Search posts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </Col>
          <Col md={2}>
            <Form.Select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
            </Form.Select>
          </Col>
          <Col md={2}>
            <Form.Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="date">Sort by Date</option>
              <option value="likes">Sort by Likes</option>
              <option value="comments">Sort by Comments</option>
              <option value="engagement">Sort by Engagement</option>
            </Form.Select>
          </Col>
          <Col md={2}>
            <Form.Select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </Form.Select>
          </Col>
        </Row>

        {/* Posts Table */}
        <div className="table-responsive">
          <Table responsive striped hover>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Caption</th>
                <th>Likes</th>
                <th>Comments</th>
                <th>Engagement</th>
                <th>Location</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPosts.map((post, index) => {
                const engagement = (post.likes || 0) + (post.comments || 0);
                const engagementRate = posts[0]?.followers > 0 
                  ? ((engagement / posts[0].followers) * 100).toFixed(2)
                  : 0;
                
                return (
                  <tr key={index}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {formatDateTime(post.datetime)}
                    </td>
                    <td>
                      <Badge bg={post.content_type === 'video' ? 'danger' : 'primary'}>
                        {post.content_type === 'video' ? (
                          <><i className="bi bi-play-circle me-1"></i>Video</>
                        ) : (
                          <><i className="bi bi-image me-1"></i>Image</>
                        )}
                      </Badge>
                    </td>
                    <td>
                      <div style={{ maxWidth: '300px' }}>
                        <div 
                          style={{ 
                            overflow: 'hidden', 
                            textOverflow: 'ellipsis', 
                            whiteSpace: 'nowrap' 
                          }}
                          title={post.caption || 'No caption'}
                        >
                          {safeRender(post.caption) || <em className="text-muted">No caption</em>}
                        </div>
                        {post.post_hashtags && Array.isArray(post.post_hashtags) && post.post_hashtags.length > 0 && (
                          <div className="mt-1">
                            {post.post_hashtags.slice(0, 3).map((tag, tagIndex) => (
                              <Badge 
                                key={tagIndex} 
                                bg="light" 
                                text="dark" 
                                className="me-1" 
                                style={{ fontSize: '0.7rem' }}
                              >
                                #{safeRender(tag)}
                              </Badge>
                            ))}
                            {post.post_hashtags.length > 3 && (
                              <small className="text-muted">
                                +{post.post_hashtags.length - 3} more
                              </small>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="d-flex align-items-center">
                        <i className="bi bi-heart-fill text-danger me-1"></i>
                        {formatNumber(post.likes)}
                      </div>
                    </td>
                    <td>
                      <div className="d-flex align-items-center">
                        <i className="bi bi-chat-fill text-primary me-1"></i>
                        {formatNumber(post.comments)}
                      </div>
                    </td>
                    <td>
                      <Badge bg={engagement > 1000 ? 'success' : engagement > 100 ? 'warning' : 'secondary'}>
                        {formatNumber(engagement)}
                        {engagementRate > 0 && (
                          <small className="ms-1">({engagementRate}%)</small>
                        )}
                      </Badge>
                    </td>
                    <td>
                      {post.location ? (
                        <span title={post.location}>
                          <i className="bi bi-geo-alt me-1"></i>
                          {safeRender(post.location)}
                        </span>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td>
                      {post.url && (
                        <Button
                          size="sm"
                          variant="outline-primary"
                          href={post.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="View post on Instagram"
                        >
                          <i className="bi bi-box-arrow-up-right"></i>
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </div>

        {filteredPosts.length === 0 && searchTerm && (
          <Alert variant="warning" className="text-center">
            <i className="bi bi-search me-2"></i>
            No posts found matching "{searchTerm}"
          </Alert>
        )}
      </Card.Body>
    </Card>
  );
};

export default PostsTab;