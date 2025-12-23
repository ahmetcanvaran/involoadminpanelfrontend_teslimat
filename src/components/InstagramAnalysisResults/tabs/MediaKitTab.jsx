import { useState, useEffect, useMemo } from 'react';
import {
  Card,
  Form,
  Button,
  Row,
  Col,
  Alert,
  Spinner,
  InputGroup,
  Accordion,
  Badge
} from 'react-bootstrap';
import { instagramAPI } from '../../../services/api';

const MediaKitTab = ({ resultId, profileSummary, allMediaList }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form state - Personal Information
  const [formData, setFormData] = useState({
    fullname: '',
    email: '',
    phone: '',
    address: '',
    website: '',
    about_me: '',
    utc_offset: 0
  });

  // Social Media Accounts
  const [socialMedia, setSocialMedia] = useState({
    youtube_account: '',
    youtube_subscribers: 0,
    tiktok_account: '',
    tiktok_followers: 0
  });

  // Sample Posts Selection (6 featured media)
  const [selectedPosts, setSelectedPosts] = useState({
    bestEngagedPost: true,
    bestEngagedReel: true,
    mostViewedPost: true,
    mostViewedReel: true,
    mostValuablePost: true,
    mostValuableReel: true
  });

  // Working Brands (4 static entries)
  const [workingBrands, setWorkingBrands] = useState([
    { brand_name: '', brand_website: '' },
    { brand_name: '', brand_website: '' },
    { brand_name: '', brand_website: '' },
    { brand_name: '', brand_website: '' }
  ]);

  // Content Pricing
  const [contentPricing, setContentPricing] = useState({
    post: 0,
    reels: 0
  });

  // Visibility Controls
  const [visibilityControls, setVisibilityControls] = useState({
    social_medias_hidden: false,
    metrics_hidden: false,
    countries_hidden: false,
    age_ranges_hidden: false,
    genders_hidden: false,
    follower_growth_hidden: false,
    sample_posts_hidden: false,
    working_brands_hidden: false,
    content_pricing_hidden: false
  });

  // Calculate featured media from allMediaList
  const featuredMedia = useMemo(() => {
    if (!allMediaList || allMediaList.length === 0) {
      return {
        bestEngagedPost: null,
        bestEngagedReel: null,
        mostViewedPost: null,
        mostViewedReel: null,
        mostValuablePost: null,
        mostValuableReel: null
      };
    }

    const getTopMedia = (mediaType, sortBy) => {
      const filtered = allMediaList.filter(media => {
        const productType = media.media_product_type?.toUpperCase();
        if (mediaType === 'FEED') {
          return productType === 'FEED' || productType === 'IGTV';
        } else if (mediaType === 'REELS') {
          return productType === 'REELS';
        }
        return false;
      });

      if (filtered.length === 0) return null;

      const sorted = [...filtered].sort((a, b) => {
        let valueA, valueB;
        switch (sortBy) {
          case 'engagement':
            valueA = a.calculated_metrics?.engagement_rate || 0;
            valueB = b.calculated_metrics?.engagement_rate || 0;
            break;
          case 'views':
            valueA = a.metrics?.views || 0;
            valueB = b.metrics?.views || 0;
            break;
          case 'value':
            valueA = a.calculated_metrics?.estimated_value_euros || 0;
            valueB = b.calculated_metrics?.estimated_value_euros || 0;
            break;
          default:
            valueA = 0;
            valueB = 0;
        }
        return valueB - valueA;
      });

      return sorted[0];
    };

    return {
      bestEngagedPost: getTopMedia('FEED', 'engagement'),
      bestEngagedReel: getTopMedia('REELS', 'engagement'),
      mostViewedPost: getTopMedia('FEED', 'views'),
      mostViewedReel: getTopMedia('REELS', 'views'),
      mostValuablePost: getTopMedia('FEED', 'value'),
      mostValuableReel: getTopMedia('REELS', 'value')
    };
  }, [allMediaList]);

  // Pre-fill form with data from profile summary
  useEffect(() => {
    if (profileSummary) {
      setFormData(prev => ({
        ...prev,
        fullname: profileSummary.name || '',
        website: profileSummary.website || '',
        about_me: profileSummary.biography || ''
      }));
    }

    // Set UTC offset based on user's timezone
    const offset = -(new Date().getTimezoneOffset() / 60);
    setFormData(prev => ({
      ...prev,
      utc_offset: offset
    }));
  }, [profileSummary]);

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? 0 : parseInt(value, 10)) : value
    }));
  };

  const handleSocialMediaChange = (e) => {
    const { name, value, type } = e.target;
    setSocialMedia(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? 0 : parseInt(value, 10)) : value
    }));
  };

  const handlePostSelectionChange = (key) => {
    setSelectedPosts(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleBrandChange = (index, field, value) => {
    setWorkingBrands(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handlePricingChange = (e) => {
    const { name, value } = e.target;
    setContentPricing(prev => ({
      ...prev,
      [name]: value === '' ? 0 : parseInt(value, 10)
    }));
  };

  const handleVisibilityChange = (key) => {
    setVisibilityControls(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const formatNumber = (num) => {
    if (!num && num !== 0) return '0';
    return num.toLocaleString();
  };

  const formatPercentage = (num) => {
    if (!num && num !== 0) return '0%';
    return `${num.toFixed(1)}%`;
  };

  const handleGenerateMediaKit = async () => {
    if (!resultId) {
      setError('No result ID available. Cannot generate media kit.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      // Build sample_post_ids from selected featured media
      const samplePostIds = [];
      Object.entries(selectedPosts).forEach(([key, isSelected]) => {
        if (isSelected && featuredMedia[key]?.media_id) {
          samplePostIds.push(featuredMedia[key].media_id);
        }
      });

      // Filter out empty brands
      const filteredBrands = workingBrands.filter(
        brand => brand.brand_name && brand.brand_name.trim() !== ''
      );

      // Build the user_data payload
      const userData = {
        ...formData,
        ...socialMedia,
        sample_post_ids: samplePostIds,
        working_brands: filteredBrands,
        content_pricing: contentPricing,
        ...visibilityControls
      };

      const response = await instagramAPI.createMediaKit(resultId, userData);

      // Create blob from response data
      const blob = new Blob([response.data], { type: 'application/pdf' });

      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `media_kit_${resultId}.pdf`;

      // Trigger download
      document.body.appendChild(link);
      link.click();

      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      setSuccess('Media kit downloaded successfully!');
    } catch (err) {
      console.error('Error generating media kit:', err);

      // Try to parse error message from blob response
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const errorData = JSON.parse(text);
          setError(errorData.message || 'Failed to generate media kit');
        } catch {
          setError('Failed to generate media kit. Please try again.');
        }
      } else {
        setError(err.response?.data?.message || 'Failed to generate media kit. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Count selected posts
  const selectedPostCount = Object.values(selectedPosts).filter(Boolean).length;

  // Count brands with data
  const brandsWithData = workingBrands.filter(b => b.brand_name.trim() !== '').length;

  // Render a featured media card
  const renderFeaturedMediaCard = (key, label, metric, metricLabel, media) => {
    const isSelected = selectedPosts[key];
    const hasMedia = media !== null;

    return (
      <Col md={4} className="mb-3">
        <Card
          className={`h-100 ${isSelected && hasMedia ? 'border-primary' : ''} ${!hasMedia ? 'opacity-50' : ''}`}
          style={{ cursor: hasMedia ? 'pointer' : 'not-allowed' }}
          onClick={() => hasMedia && handlePostSelectionChange(key)}
        >
          <Card.Body className="p-2">
            <div className="d-flex align-items-start">
              <Form.Check
                type="checkbox"
                checked={isSelected && hasMedia}
                onChange={() => {}}
                disabled={!hasMedia}
                className="me-2 mt-1"
              />
              <div className="flex-grow-1">
                <div className="d-flex justify-content-between align-items-start mb-1">
                  <small className="fw-bold text-truncate" style={{ maxWidth: '120px' }}>
                    {label}
                  </small>
                  {hasMedia && (
                    <Badge bg={key.includes('Reel') ? 'danger' : 'primary'} className="ms-1">
                      {key.includes('Reel') ? 'Reel' : 'Post'}
                    </Badge>
                  )}
                </div>
                {hasMedia ? (
                  <>
                    <div className="d-flex align-items-center mb-1">
                      {media.media_metadata?.thumbnail_url ? (
                        <img
                          src={media.media_metadata.thumbnail_url}
                          alt="Thumbnail"
                          className="rounded me-2"
                          style={{ width: '40px', height: '40px', objectFit: 'cover' }}
                        />
                      ) : (
                        <div
                          className="bg-secondary rounded me-2 d-flex align-items-center justify-content-center"
                          style={{ width: '40px', height: '40px' }}
                        >
                          <i className={`bi ${key.includes('Reel') ? 'bi-play-circle' : 'bi-image'} text-white`}></i>
                        </div>
                      )}
                      <div>
                        <div className="text-success fw-bold small">
                          {metricLabel === 'engagement' && formatPercentage(metric)}
                          {metricLabel === 'views' && formatNumber(metric)}
                          {metricLabel === 'value' && `€${metric?.toFixed(0) || 0}`}
                        </div>
                        <small className="text-muted" style={{ fontSize: '0.7rem' }}>
                          {metricLabel === 'engagement' && 'Engagement'}
                          {metricLabel === 'views' && 'Views'}
                          {metricLabel === 'value' && 'Value'}
                        </small>
                      </div>
                    </div>
                    <small className="text-muted d-block text-truncate" style={{ fontSize: '0.7rem' }}>
                      {media.media_metadata?.caption?.substring(0, 50) || 'No caption'}
                      {media.media_metadata?.caption?.length > 50 && '...'}
                    </small>
                  </>
                ) : (
                  <small className="text-muted">No media available</small>
                )}
              </div>
            </div>
          </Card.Body>
        </Card>
      </Col>
    );
  };

  return (
    <div>
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </Alert>
      )}

      {success && (
        <Alert variant="success" dismissible onClose={() => setSuccess('')}>
          <i className="bi bi-check-circle me-2"></i>
          {success}
        </Alert>
      )}

      <Alert variant="info" className="mb-4">
        <i className="bi bi-info-circle me-2"></i>
        Fill in your information to generate a professional PDF media kit. Expand each section to customize.
      </Alert>

      <Accordion defaultActiveKey={['0']} alwaysOpen className="mb-4">
        {/* Personal Information */}
        <Accordion.Item eventKey="0">
          <Accordion.Header>
            <i className="bi bi-person me-2"></i>
            Personal Information
          </Accordion.Header>
          <Accordion.Body>
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Full Name</Form.Label>
                  <Form.Control
                    type="text"
                    name="fullname"
                    value={formData.fullname}
                    onChange={handleInputChange}
                    placeholder="Enter your full name"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Email Address</Form.Label>
                  <Form.Control
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="your@email.com"
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Phone Number</Form.Label>
                  <Form.Control
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="+1 234 567 8900"
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Website</Form.Label>
                  <Form.Control
                    type="url"
                    name="website"
                    value={formData.website}
                    onChange={handleInputChange}
                    placeholder="https://yourwebsite.com"
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row className="mb-3">
              <Col md={8}>
                <Form.Group>
                  <Form.Label>Address</Form.Label>
                  <Form.Control
                    type="text"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="123 Main Street, City, Country"
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group>
                  <Form.Label>Timezone (UTC)</Form.Label>
                  <InputGroup>
                    <InputGroup.Text>UTC</InputGroup.Text>
                    <Form.Control
                      type="number"
                      name="utc_offset"
                      value={formData.utc_offset}
                      onChange={handleInputChange}
                      min={-12}
                      max={14}
                    />
                  </InputGroup>
                </Form.Group>
              </Col>
            </Row>

            <Form.Group>
              <Form.Label>About Me / Bio</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                name="about_me"
                value={formData.about_me}
                onChange={handleInputChange}
                placeholder="Tell brands about yourself..."
              />
            </Form.Group>
          </Accordion.Body>
        </Accordion.Item>

        {/* Social Media Accounts */}
        <Accordion.Item eventKey="1">
          <Accordion.Header>
            <i className="bi bi-share me-2"></i>
            Other Social Media Accounts
          </Accordion.Header>
          <Accordion.Body>
            <Row className="mb-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    <i className="bi bi-youtube text-danger me-1"></i>
                    YouTube Channel
                  </Form.Label>
                  <InputGroup>
                    <InputGroup.Text>@</InputGroup.Text>
                    <Form.Control
                      type="text"
                      name="youtube_account"
                      value={socialMedia.youtube_account}
                      onChange={handleSocialMediaChange}
                      placeholder="yourchannel"
                    />
                  </InputGroup>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>YouTube Subscribers</Form.Label>
                  <Form.Control
                    type="number"
                    name="youtube_subscribers"
                    value={socialMedia.youtube_subscribers}
                    onChange={handleSocialMediaChange}
                    min={0}
                  />
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>
                    <i className="bi bi-tiktok me-1"></i>
                    TikTok Account
                  </Form.Label>
                  <InputGroup>
                    <InputGroup.Text>@</InputGroup.Text>
                    <Form.Control
                      type="text"
                      name="tiktok_account"
                      value={socialMedia.tiktok_account}
                      onChange={handleSocialMediaChange}
                      placeholder="yourtiktok"
                    />
                  </InputGroup>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>TikTok Followers</Form.Label>
                  <Form.Control
                    type="number"
                    name="tiktok_followers"
                    value={socialMedia.tiktok_followers}
                    onChange={handleSocialMediaChange}
                    min={0}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Accordion.Body>
        </Accordion.Item>

        {/* Sample Posts */}
        <Accordion.Item eventKey="2">
          <Accordion.Header>
            <i className="bi bi-images me-2"></i>
            Sample Posts
            <Badge bg="primary" className="ms-2">{selectedPostCount}/6</Badge>
          </Accordion.Header>
          <Accordion.Body>
            <p className="text-muted small mb-3">
              Select which of your top-performing content to showcase in the media kit.
            </p>

            {allMediaList && allMediaList.length > 0 ? (
              <Row>
                {renderFeaturedMediaCard(
                  'bestEngagedPost',
                  'Best Engaged Post',
                  featuredMedia.bestEngagedPost?.calculated_metrics?.engagement_rate,
                  'engagement',
                  featuredMedia.bestEngagedPost
                )}
                {renderFeaturedMediaCard(
                  'bestEngagedReel',
                  'Best Engaged Reel',
                  featuredMedia.bestEngagedReel?.calculated_metrics?.engagement_rate,
                  'engagement',
                  featuredMedia.bestEngagedReel
                )}
                {renderFeaturedMediaCard(
                  'mostViewedPost',
                  'Most Viewed Post',
                  featuredMedia.mostViewedPost?.metrics?.views,
                  'views',
                  featuredMedia.mostViewedPost
                )}
                {renderFeaturedMediaCard(
                  'mostViewedReel',
                  'Most Viewed Reel',
                  featuredMedia.mostViewedReel?.metrics?.views,
                  'views',
                  featuredMedia.mostViewedReel
                )}
                {renderFeaturedMediaCard(
                  'mostValuablePost',
                  'Most Valuable Post',
                  featuredMedia.mostValuablePost?.calculated_metrics?.estimated_value_euros,
                  'value',
                  featuredMedia.mostValuablePost
                )}
                {renderFeaturedMediaCard(
                  'mostValuableReel',
                  'Most Valuable Reel',
                  featuredMedia.mostValuableReel?.calculated_metrics?.estimated_value_euros,
                  'value',
                  featuredMedia.mostValuableReel
                )}
              </Row>
            ) : (
              <Alert variant="warning">
                <i className="bi bi-exclamation-triangle me-2"></i>
                No media data available. Please visit the Media Analysis tab first to load media data.
              </Alert>
            )}
          </Accordion.Body>
        </Accordion.Item>

        {/* Working Brands */}
        <Accordion.Item eventKey="3">
          <Accordion.Header>
            <i className="bi bi-building me-2"></i>
            Brands You've Worked With
            {brandsWithData > 0 && <Badge bg="success" className="ms-2">{brandsWithData}/4</Badge>}
          </Accordion.Header>
          <Accordion.Body>
            <p className="text-muted small mb-3">
              Add up to 4 brands you've collaborated with. Only brands with names will be included.
            </p>

            {workingBrands.map((brand, index) => (
              <Row key={index} className="mb-2 align-items-end">
                <Col md={5}>
                  <Form.Group>
                    {index === 0 && <Form.Label>Brand Name</Form.Label>}
                    <Form.Control
                      type="text"
                      value={brand.brand_name}
                      onChange={(e) => handleBrandChange(index, 'brand_name', e.target.value)}
                      placeholder={`Brand ${index + 1}`}
                    />
                  </Form.Group>
                </Col>
                <Col md={7}>
                  <Form.Group>
                    {index === 0 && <Form.Label>Website</Form.Label>}
                    <Form.Control
                      type="url"
                      value={brand.brand_website}
                      onChange={(e) => handleBrandChange(index, 'brand_website', e.target.value)}
                      placeholder="https://brand-website.com"
                    />
                  </Form.Group>
                </Col>
              </Row>
            ))}
          </Accordion.Body>
        </Accordion.Item>

        {/* Content Pricing */}
        <Accordion.Item eventKey="4">
          <Accordion.Header>
            <i className="bi bi-currency-dollar me-2"></i>
            Content Pricing
          </Accordion.Header>
          <Accordion.Body>
            <p className="text-muted small mb-3">
              Set your prices for sponsored content (in Turkish Lira).
            </p>

            <Row>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Feed Post Price</Form.Label>
                  <InputGroup>
                    <InputGroup.Text>TL</InputGroup.Text>
                    <Form.Control
                      type="number"
                      name="post"
                      value={contentPricing.post}
                      onChange={handlePricingChange}
                      min={0}
                      placeholder="0"
                    />
                  </InputGroup>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Reels Price</Form.Label>
                  <InputGroup>
                    <InputGroup.Text>TL</InputGroup.Text>
                    <Form.Control
                      type="number"
                      name="reels"
                      value={contentPricing.reels}
                      onChange={handlePricingChange}
                      min={0}
                      placeholder="0"
                    />
                  </InputGroup>
                </Form.Group>
              </Col>
            </Row>
          </Accordion.Body>
        </Accordion.Item>

        {/* Visibility Controls */}
        <Accordion.Item eventKey="5">
          <Accordion.Header>
            <i className="bi bi-eye me-2"></i>
            Customize PDF Sections
          </Accordion.Header>
          <Accordion.Body>
            <p className="text-muted small mb-3">
              Toggle sections to show or hide them in the generated PDF.
            </p>

            <Row>
              <Col md={6}>
                <h6 className="text-muted mb-2">Demographics</h6>
                <Form.Check
                  type="switch"
                  id="countries_hidden"
                  label="Show Countries"
                  checked={!visibilityControls.countries_hidden}
                  onChange={() => handleVisibilityChange('countries_hidden')}
                  className="mb-2"
                />
                <Form.Check
                  type="switch"
                  id="age_ranges_hidden"
                  label="Show Age Ranges"
                  checked={!visibilityControls.age_ranges_hidden}
                  onChange={() => handleVisibilityChange('age_ranges_hidden')}
                  className="mb-2"
                />
                <Form.Check
                  type="switch"
                  id="genders_hidden"
                  label="Show Genders"
                  checked={!visibilityControls.genders_hidden}
                  onChange={() => handleVisibilityChange('genders_hidden')}
                  className="mb-2"
                />
              </Col>
              <Col md={6}>
                <h6 className="text-muted mb-2">Analytics & Content</h6>
                <Form.Check
                  type="switch"
                  id="metrics_hidden"
                  label="Show Metrics"
                  checked={!visibilityControls.metrics_hidden}
                  onChange={() => handleVisibilityChange('metrics_hidden')}
                  className="mb-2"
                />
                <Form.Check
                  type="switch"
                  id="follower_growth_hidden"
                  label="Show Follower Growth"
                  checked={!visibilityControls.follower_growth_hidden}
                  onChange={() => handleVisibilityChange('follower_growth_hidden')}
                  className="mb-2"
                />
                <Form.Check
                  type="switch"
                  id="social_medias_hidden"
                  label="Show Social Media Links"
                  checked={!visibilityControls.social_medias_hidden}
                  onChange={() => handleVisibilityChange('social_medias_hidden')}
                  className="mb-2"
                />
                <Form.Check
                  type="switch"
                  id="sample_posts_hidden"
                  label="Show Sample Posts"
                  checked={!visibilityControls.sample_posts_hidden}
                  onChange={() => handleVisibilityChange('sample_posts_hidden')}
                  className="mb-2"
                />
                <Form.Check
                  type="switch"
                  id="working_brands_hidden"
                  label="Show Working Brands"
                  checked={!visibilityControls.working_brands_hidden}
                  onChange={() => handleVisibilityChange('working_brands_hidden')}
                  className="mb-2"
                />
                <Form.Check
                  type="switch"
                  id="content_pricing_hidden"
                  label="Show Content Pricing"
                  checked={!visibilityControls.content_pricing_hidden}
                  onChange={() => handleVisibilityChange('content_pricing_hidden')}
                />
              </Col>
            </Row>
          </Accordion.Body>
        </Accordion.Item>
      </Accordion>

      {/* Generate Button */}
      <Card>
        <Card.Body>
          <div className="d-grid gap-2">
            <Button
              variant="primary"
              size="lg"
              onClick={handleGenerateMediaKit}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Generating Media Kit...
                </>
              ) : (
                <>
                  <i className="bi bi-download me-2"></i>
                  Generate & Download Media Kit PDF
                </>
              )}
            </Button>
          </div>
          <div className="text-center mt-2">
            <small className="text-muted">
              <i className="bi bi-clock me-1"></i>
              PDF generation typically takes 3-5 seconds
            </small>
          </div>
        </Card.Body>
      </Card>
    </div>
  );
};

export default MediaKitTab;
