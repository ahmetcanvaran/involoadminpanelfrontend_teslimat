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
  Badge,
  Table,
  Tab,
  Tabs
} from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { datasetAPI } from '../services/api';
import RawDataTab from '../components/UserDetails/RawDataTab';
import TextDataTab from '../components/UserDetails/TextDataTab';
import ProfileTab from '../components/UserDetails/ProfileTab';
import PostsTab from '../components/UserDetails/PostsTab';

// Simple Error Boundary Component
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <Alert variant="danger">
          <h5>Something went wrong while rendering this section</h5>
          <p>Error: {this.state.error?.message || 'Unknown error'}</p>
          <Button variant="outline-danger" size="sm" onClick={() => this.setState({ hasError: false, error: null })}>
            Try Again
          </Button>
        </Alert>
      );
    }

    return this.props.children;
  }
}

const UserDetails = () => {
  const { igUrl } = useParams();
  const navigate = useNavigate();
  
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Decode the URL parameter
  const decodedIgUrl = decodeURIComponent(igUrl);

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true);
        const response = await datasetAPI.getUserData(decodedIgUrl);
        
        if (response.status === 'success') {
          console.log('User data received:', response.data); // Debug log
          setUserData(response.data);
        } else {
          setError(response.message || 'Failed to load user data');
        }
      } catch (err) {
        console.error('Error fetching user data:', err);
        if (err.response?.status === 404) {
          setError('User not found in dataset');
        } else if (err.response?.status === 400) {
          setError('Invalid Instagram URL provided');
        } else {
          setError('Failed to load user data. Please try again later.');
        }
      } finally {
        setLoading(false);
      }
    };

    if (decodedIgUrl) {
      fetchUserData();
    }
  }, [decodedIgUrl]);

  // Helper function to format date (only used in Technical Details tab now)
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

  // Helper function to safely render values (only used in Technical Details tab now)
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

  // Render loading state
  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="d-flex justify-content-center align-items-center" style={{ height: '80vh' }}>
          <div className="text-center">
            <Spinner animation="border" className="mb-3" />
            <p>Loading user details...</p>
          </div>
        </Container>
      </>
    );
  }

  // Render error state
  if (error) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Alert variant="danger">{error}</Alert>
          <Button variant="primary" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left me-2"></i>
            Go Back
          </Button>
        </Container>
      </>
    );
  }

  // Render user not found
  if (!userData?.exists) {
    return (
      <>
        <Navigation />
        <Container className="mt-4">
          <Alert variant="warning">
            User with Instagram URL "{decodedIgUrl}" was not found in the dataset.
          </Alert>
          <Button variant="primary" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left me-2"></i>
            Go Back
          </Button>
        </Container>
      </>
    );
  }

  const { metadata, downloaded, data } = userData;

  return (
    <>
      <Navigation />
      <Container className="mt-4">
        {/* Header */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <h1>User Details</h1>
          <Button variant="outline-secondary" onClick={() => navigate(-1)}>
            <i className="bi bi-arrow-left me-2"></i>
            Go Back
          </Button>
        </div>

        {/* User Status Card */}
        <Card className="mb-4">
          <Card.Body>
            <Row>
              <Col md={8}>
                <h5>
                  <i className="bi bi-instagram me-2"></i>
                  {decodedIgUrl.replace('https://www.instagram.com/', '@')}
                </h5>
                <p className="mb-2">
                  <strong>Full URL:</strong>{' '}
                  <a href={decodedIgUrl} target="_blank" rel="noopener noreferrer">
                    {decodedIgUrl}
                  </a>
                </p>
                <p className="mb-2">
                  <strong>Category:</strong> {safeRender(metadata.category)}
                  {metadata.subcategory && (
                    <>
                      {' > '}
                      <span className="text-muted">{safeRender(metadata.subcategory)}</span>
                    </>
                  )}
                </p>
                <p className="mb-0">
                  <strong>Status:</strong>{' '}
                  {downloaded ? (
                    <Badge bg="success">Downloaded</Badge>
                  ) : (
                    <Badge bg="secondary">Not Downloaded</Badge>
                  )}
                </p>
                {/* Info about potential image loading issues */}
                {downloaded && (
                  <div className="mt-2">
                    <small className="text-muted">
                      <i className="bi bi-info-circle me-1"></i>
                      Note: Profile images may not display due to Instagram's CDN restrictions
                    </small>
                  </div>
                )}
              </Col>
              <Col md={4} className="text-end">
                {downloaded && (
                  <div>
                    <small className="text-muted">Downloaded At:</small><br />
                    <strong>{formatDateTime(metadata.downloaded_at)}</strong>
                    {metadata.downloaded_batch_id && (
                      <>
                        <br />
                        <small className="text-muted">Batch ID:</small><br />
                        <code style={{ fontSize: '0.8rem' }}>
                          {metadata.downloaded_batch_id}
                        </code>
                      </>
                    )}
                  </div>
                )}
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* Profile Data */}
        {downloaded && data?.user_profile_data ? (
          <ErrorBoundary>
            <Tabs defaultActiveKey="profile" className="mb-3">
            {/* Profile Tab */}
            <Tab eventKey="profile" title="Profile Information">
              <ProfileTab 
                profileData={data.user_profile_data} 
                metadata={metadata}
                decodedIgUrl={decodedIgUrl}
              />
            </Tab>

            {/* Posts Tab */}
            {data.user_profile_data.posts && data.user_profile_data.posts.length > 0 && (
              <Tab eventKey="posts" title={`Posts (${data.user_profile_data.posts.length})`}>
                <PostsTab posts={data.user_profile_data.posts} />
              </Tab>
            )}

            {/* Raw Data Tab */}
            <Tab eventKey="rawdata" title="Raw Data">
              <RawDataTab userData={data.user_profile_data} />
            </Tab>

            {/* Text Data Tab */}
            <Tab eventKey="textdata" title="Text Data">
              <TextDataTab igUrl={decodedIgUrl} />
            </Tab>

            {/* Technical Details Tab */}
            <Tab eventKey="technical" title="Technical Details">
              <Card>
                <Card.Body>
                  <Row>
                    <Col md={6}>
                      <h6>Dataset Information</h6>
                      <Table responsive striped bordered size="sm" className="mb-4">
                        <tbody>
                          <tr>
                            <td><strong>Category</strong></td>
                            <td>{safeRender(metadata.category)}</td>
                          </tr>
                          {metadata.subcategory && (
                            <tr>
                              <td><strong>Subcategory</strong></td>
                              <td>{safeRender(metadata.subcategory)}</td>
                            </tr>
                          )}
                          <tr>
                            <td><strong>Downloaded</strong></td>
                            <td>{downloaded ? 'Yes' : 'No'}</td>
                          </tr>
                          {downloaded && (
                            <>
                              <tr>
                                <td><strong>Downloaded At</strong></td>
                                <td>{formatDateTime(metadata.downloaded_at)}</td>
                              </tr>
                              <tr>
                                <td><strong>Batch ID</strong></td>
                                <td>
                                  <code style={{ fontSize: '0.8rem', wordBreak: 'break-all' }}>
                                    {safeRender(metadata.downloaded_batch_id)}
                                  </code>
                                </td>
                              </tr>
                            </>
                          )}
                        </tbody>
                      </Table>
                    </Col>
                    
                    {data?.user_profile_data && (
                      <Col md={6}>
                        <h6>Profile Technical Data</h6>
                        <Table responsive striped bordered size="sm">
                          <tbody>
                            <tr>
                              <td><strong>Facebook ID</strong></td>
                              <td><code>{safeRender(data.user_profile_data.fbid)}</code></td>
                            </tr>
                            <tr>
                              <td><strong>Instagram ID</strong></td>
                              <td><code>{safeRender(data.user_profile_data.id)}</code></td>
                            </tr>
                            <tr>
                              <td><strong>Timestamp</strong></td>
                              <td>{formatDateTime(data.user_profile_data.timestamp)}</td>
                            </tr>
                            <tr>
                              <td><strong>Recently Joined</strong></td>
                              <td>{data.user_profile_data.is_joined_recently ? 'Yes' : 'No'}</td>
                            </tr>
                            <tr>
                              <td><strong>Has Channel</strong></td>
                              <td>{data.user_profile_data.has_channel ? 'Yes' : 'No'}</td>
                            </tr>
                            {data.user_profile_data.partner_id && (
                              <tr>
                                <td><strong>Partner ID</strong></td>
                                <td><code>{safeRender(data.user_profile_data.partner_id)}</code></td>
                              </tr>
                            )}
                          </tbody>
                        </Table>
                      </Col>
                    )}
                  </Row>
                </Card.Body>
              </Card>
            </Tab>
          </Tabs>
          </ErrorBoundary>
        ) : (
          <Alert variant="info">
            <h5>User Not Downloaded</h5>
            <p>This user exists in the dataset but has not been downloaded yet. Only metadata is available.</p>
            <hr />
            <p className="mb-0">
              <strong>Category:</strong> {safeRender(metadata.category)}
              {metadata.subcategory && ` > ${safeRender(metadata.subcategory)}`}
            </p>
          </Alert>
        )}
      </Container>
    </>
  );
};

export default UserDetails;