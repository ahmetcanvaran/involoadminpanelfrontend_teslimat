import React, { useState, useMemo } from 'react';
import {
  Row,
  Col,
  Card,
  Alert,
  ProgressBar,
  ListGroup,
  Badge,
  ButtonGroup,
  Button
} from 'react-bootstrap';
import GenderPieChart from '../components/GenderPieChart';
import {
  processAllDemographics,
  normalizeDemographicsData,
  isDemographicsEmpty,
  isDemographicsCategoryEmpty,
  getAvailableAudienceTypes,
  sortLocationData,
  calculatePercentage,
  getGenderLabel,
  getGenderVariant
} from '../utils/demographicsUtils';

/**
 * DemographicsTab Component
 *
 * Displays demographic information for Instagram analysis results
 * Supports multiple audience types: follower, reached, engaged
 * Handles both old and new API data formats
 */
const DemographicsTab = ({ demographics, formatNumber, isInfluencer = false }) => {
  // Process demographics data to normalize format
  const processedDemographics = useMemo(() => {
    return processAllDemographics(demographics);
  }, [demographics]);

  // Get available audience types
  const availableTypes = useMemo(() => {
    return getAvailableAudienceTypes(processedDemographics);
  }, [processedDemographics]);

  // Set default audience type to first available or 'follower'
  const [selectedAudienceType, setSelectedAudienceType] = useState(
    availableTypes.length > 0 ? availableTypes[0] : 'follower'
  );

  // Get audience type display labels
  const getAudienceTypeLabel = (type) => {
    const labels = {
      'follower': 'Follower Demographics',
      'reached': 'Reached Audience Demographics',
      'engaged': 'Engaged Audience Demographics'
    };
    return labels[type] || type;
  };

  // Get audience type key for accessing data
  const getAudienceTypeKey = (type) => {
    const keys = {
      'follower': 'follower_demographics',
      'reached': 'reached_audience_demographics',
      'engaged': 'engaged_audience_demographics'
    };
    return keys[type];
  };

  // Get current audience demographics
  const currentDemographics = useMemo(() => {
    if (!processedDemographics) return null;
    const key = getAudienceTypeKey(selectedAudienceType);
    return processedDemographics[key];
  }, [processedDemographics, selectedAudienceType]);

  /**
   * Render demographic data as progress bars
   */
  const renderDemographicData = (demographicData, title) => {
    if (isDemographicsEmpty(demographicData)) {
      return (
        <div className="text-muted text-center py-3">
          <i className="bi bi-info-circle me-2"></i>
          No {title} data available
        </div>
      );
    }

    try {
      const normalized = normalizeDemographicsData(demographicData);
      const { data, total } = normalized;

      return Object.entries(data).map(([key, value]) => {
        const numValue = parseFloat(value) || 0;
        const percentage = calculatePercentage(numValue, total);

        // Determine progress bar variant based on data type
        let variant = 'info';
        let displayKey = key;

        if (title === 'gender') {
          variant = getGenderVariant(key);
          displayKey = getGenderLabel(key);
        }

        return (
          <div key={key} className="mb-2">
            <div className="d-flex justify-content-between">
              <span>{displayKey}</span>
              <span>{percentage.toFixed(1)}% ({formatNumber(numValue)})</span>
            </div>
            <ProgressBar now={percentage} variant={variant} />
          </div>
        );
      });
    } catch (error) {
      console.error(`Error rendering ${title} data:`, error);
      return (
        <div className="text-muted">
          <i className="bi bi-exclamation-triangle me-2"></i>
          Unable to display {title} data
        </div>
      );
    }
  };

  /**
   * Render location list (cities/countries)
   */
  const renderLocationList = (demographicData, title) => {
    if (isDemographicsEmpty(demographicData)) {
      return (
        <ListGroup.Item className="text-muted text-center">
          <i className="bi bi-info-circle me-2"></i>
          No {title} data available
        </ListGroup.Item>
      );
    }

    try {
      const normalized = normalizeDemographicsData(demographicData);
      const { total } = normalized;

      // Sort and get top 10 locations
      const sortedLocations = sortLocationData(demographicData, 10);

      if (sortedLocations.length === 0) {
        return (
          <ListGroup.Item className="text-muted text-center">
            <i className="bi bi-info-circle me-2"></i>
            No {title} data available
          </ListGroup.Item>
        );
      }

      return sortedLocations.map(({ location, count }) => {
        const percentage = calculatePercentage(count, total);

        return (
          <ListGroup.Item key={location} className="d-flex justify-content-between">
            <span>{location}</span>
            <Badge bg="secondary">{percentage.toFixed(1)}% ({formatNumber(count)})</Badge>
          </ListGroup.Item>
        );
      });
    } catch (error) {
      console.error(`Error rendering ${title} data:`, error);
      return (
        <ListGroup.Item className="text-muted">
          <i className="bi bi-exclamation-triangle me-2"></i>
          Unable to display {title} data
        </ListGroup.Item>
      );
    }
  };

  // If no demographics data at all
  if (!processedDemographics) {
    return (
      <Alert variant="info">
        <i className="bi bi-info-circle me-2"></i>
        Demographics data is not available for this analysis.
      </Alert>
    );
  }

  // If no audience types are available
  if (availableTypes.length === 0) {
    return (
      <Alert variant="info">
        <i className="bi bi-info-circle me-2"></i>
        No demographic data is available for any audience type.
      </Alert>
    );
  }

  // If current demographics is empty
  const isCurrentEmpty = isDemographicsCategoryEmpty(currentDemographics);

  return (
    <div>
      {/* Audience Type Selector - Only show if multiple types available */}
      {availableTypes.length > 1 && (
        <Card className="mb-4">
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center">
              <h6 className="mb-0">
                <i className="bi bi-people me-2"></i>
                Select Audience Type
              </h6>
              <ButtonGroup>
                {availableTypes.includes('follower') && (
                  <Button
                    variant={selectedAudienceType === 'follower' ? 'primary' : 'outline-primary'}
                    size="sm"
                    onClick={() => setSelectedAudienceType('follower')}
                  >
                    <i className="bi bi-person-check me-1"></i>
                    Followers
                  </Button>
                )}
                {availableTypes.includes('reached') && (
                  <Button
                    variant={selectedAudienceType === 'reached' ? 'primary' : 'outline-primary'}
                    size="sm"
                    onClick={() => setSelectedAudienceType('reached')}
                  >
                    <i className="bi bi-broadcast me-1"></i>
                    Reached
                  </Button>
                )}
                {availableTypes.includes('engaged') && (
                  <Button
                    variant={selectedAudienceType === 'engaged' ? 'primary' : 'outline-primary'}
                    size="sm"
                    onClick={() => setSelectedAudienceType('engaged')}
                  >
                    <i className="bi bi-heart me-1"></i>
                    Engaged
                  </Button>
                )}
              </ButtonGroup>
            </div>
          </Card.Body>
        </Card>
      )}

      {/* Current Audience Type Title */}
      <div className="mb-3">
        <h5>
          <i className="bi bi-bar-chart-fill me-2"></i>
          {getAudienceTypeLabel(selectedAudienceType)}
        </h5>
      </div>

      {/* Show message if current audience type has no data */}
      {isCurrentEmpty ? (
        <Alert variant="info">
          <i className="bi bi-info-circle me-2"></i>
          No demographic data available for {getAudienceTypeLabel(selectedAudienceType).toLowerCase()}.
        </Alert>
      ) : (
        <Row>
          {/* Age Demographics */}
          {currentDemographics?.age && !isDemographicsEmpty(currentDemographics.age) && (
            <Col md={6} className="mb-4">
              <Card className="demographics-card h-100">
                <Card.Header>
                  <h6 className="mb-0">
                    <i className="bi bi-calendar-range me-2"></i>
                    Age Distribution
                    <small className="text-muted ms-2">
                      (Total: {formatNumber(normalizeDemographicsData(currentDemographics.age).total)})
                    </small>
                  </h6>
                </Card.Header>
                <Card.Body className="demographics-progress">
                  {renderDemographicData(currentDemographics.age, 'age')}
                </Card.Body>
              </Card>
            </Col>
          )}

          {/* Gender Demographics */}
          {currentDemographics?.gender && !isDemographicsEmpty(currentDemographics.gender) && (
            <Col md={6} className="mb-4">
              <Card className="demographics-card h-100">
                <Card.Header>
                  <h6 className="mb-0">
                    <i className="bi bi-gender-ambiguous me-2"></i>
                    Gender Distribution
                    <small className="text-muted ms-2">
                      (Total: {formatNumber(normalizeDemographicsData(currentDemographics.gender).total)})
                    </small>
                  </h6>
                </Card.Header>
                <Card.Body>
                  <GenderPieChart
                    genderData={currentDemographics.gender}
                    formatNumber={formatNumber}
                    isInfluencer={isInfluencer}
                  />
                </Card.Body>
              </Card>
            </Col>
          )}

          {/* Top Cities */}
          {currentDemographics?.city && !isDemographicsEmpty(currentDemographics.city) && (
            <Col md={6} className="mb-4">
              <Card className="demographics-card h-100">
                <Card.Header>
                  <h6 className="mb-0">
                    <i className="bi bi-geo-alt me-2"></i>
                    Top Cities
                    <small className="text-muted ms-2">
                      (Total: {formatNumber(normalizeDemographicsData(currentDemographics.city).total)})
                    </small>
                  </h6>
                </Card.Header>
                <Card.Body className="p-0">
                  <ListGroup variant="flush" className="location-list">
                    {renderLocationList(currentDemographics.city, 'cities')}
                  </ListGroup>
                </Card.Body>
              </Card>
            </Col>
          )}

          {/* Top Countries */}
          {currentDemographics?.country && !isDemographicsEmpty(currentDemographics.country) && (
            <Col md={6} className="mb-4">
              <Card className="demographics-card h-100">
                <Card.Header>
                  <h6 className="mb-0">
                    <i className="bi bi-globe me-2"></i>
                    Top Countries
                    <small className="text-muted ms-2">
                      (Total: {formatNumber(normalizeDemographicsData(currentDemographics.country).total)})
                    </small>
                  </h6>
                </Card.Header>
                <Card.Body className="p-0">
                  <ListGroup variant="flush" className="location-list">
                    {renderLocationList(currentDemographics.country, 'countries')}
                  </ListGroup>
                </Card.Body>
              </Card>
            </Col>
          )}
        </Row>
      )}
    </div>
  );
};

export default DemographicsTab;
