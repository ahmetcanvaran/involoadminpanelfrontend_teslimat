import React, { useState, useMemo } from 'react';
import {
  Card,
  Row,
  Col,
  Badge,
  Alert,
  Button,
  Table,
  Pagination
} from 'react-bootstrap';
import FollowerTimelineChart from '../../charts/FollowerTimelineChart';
import { getChartDataByInterval, getDateKeyByInterval } from '../../../utils/chartDataUtils';
import {
  formatDate,
  formatDateShort
} from '../../../utils/dateFormatUtils';
import { calculateRealFollowerCounts } from '../../../utils/followerCountUtils';

/**
 * GrowthAnalysisTab Component
 *
 * Displays growth analysis and activity patterns for Instagram analysis results
 * Includes follower timeline charts, activity insights, heatmap, and complete timeline table
 */
const GrowthAnalysisTab = ({
  growth_analysis,
  activity_patterns,
  chartInterval,
  setChartInterval,
  formatNumber,
  formatPercentage,
  isInfluencer = false,
  currentFollowerCount
}) => {
  // Pagination state for follower timeline table
  const [followerTimelinePage, setFollowerTimelinePage] = useState(1);
  const followerTimelinePerPage = 20;

  // Calculate real follower counts by working backwards from current count
  const enrichedTimeline = useMemo(() => {
    if (!growth_analysis?.follower_timeline || !currentFollowerCount) {
      return growth_analysis?.follower_timeline || [];
    }
    return calculateRealFollowerCounts(
      growth_analysis.follower_timeline,
      currentFollowerCount
    );
  }, [growth_analysis?.follower_timeline, currentFollowerCount]);

  // Calculate weekly stats from frontend aggregation (matches the graph)
  const weeklyStats = useMemo(() => {
    if (!growth_analysis?.follower_timeline || growth_analysis.follower_timeline.length === 0) {
      return null;
    }

    const weeklyData = getChartDataByInterval(growth_analysis.follower_timeline, 'weekly');

    if (weeklyData.length === 0) {
      return null;
    }

    // Get the last (most recent) week
    const lastWeek = weeklyData[weeklyData.length - 1];

    // Get the previous week for comparison (if exists)
    const previousWeek = weeklyData.length > 1 ? weeklyData[weeklyData.length - 2] : null;

    // Calculate week-over-week percentage change for new_follows
    let percentageChange = null;
    if (previousWeek && previousWeek.new_follows > 0) {
      percentageChange = ((lastWeek.new_follows - previousWeek.new_follows) / previousWeek.new_follows) * 100;
    }

    return {
      new_follows: lastWeek.new_follows || 0,
      unfollows: lastWeek.unfollows || 0,
      net_change: lastWeek.change || 0,
      daysInWeek: lastWeek.daysInWeek || 0,
      weekLabel: lastWeek.weekLabel || '',
      percentageChange,
      previousWeekNewFollows: previousWeek?.new_follows || null
    };
  }, [growth_analysis?.follower_timeline]);

  // Heat Map Component
  const OnlineFollowersHeatMap = ({ heatmapData }) => {
    if (!heatmapData || typeof heatmapData !== 'object') {
      return (
        <Alert variant="info">
          <i className="bi bi-info-circle me-2"></i>
          Heat map data is not available.
        </Alert>
      );
    }

    const dates = Object.keys(heatmapData).sort();
    const latestWeekDates = dates.slice(-7); // Get last 7 days

    if (latestWeekDates.length === 0) {
      return (
        <Alert variant="info">
          <i className="bi bi-info-circle me-2"></i>
          No heat map data available for the latest week.
        </Alert>
      );
    }

    // Extract all time ranges from the data
    const allTimeRanges = new Set();
    latestWeekDates.forEach(date => {
      if (heatmapData[date]) {
        Object.keys(heatmapData[date]).forEach(timeRange => {
          allTimeRanges.add(timeRange);
        });
      }
    });

    const timeRanges = Array.from(allTimeRanges).sort((a, b) => {
      // Sort by starting hour
      const aStart = parseInt(a.split(' to ')[0]);
      const bStart = parseInt(b.split(' to ')[0]);
      return aStart - bStart;
    });

    // Find max value for color scaling
    let maxValue = 0;
    latestWeekDates.forEach(date => {
      if (heatmapData[date]) {
        Object.values(heatmapData[date]).forEach(value => {
          maxValue = Math.max(maxValue, value);
        });
      }
    });

    const getIntensityColor = (value, max) => {
      if (!value || max === 0) return '#f8f9fa';
      const intensity = Math.min(value / max, 1);
      const alpha = 0.1 + (intensity * 0.8); // Range from 0.1 to 0.9
      return `rgba(13, 110, 253, ${alpha})`; // Bootstrap primary blue
    };

    return (
      <div className="heat-map-container">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="mb-0 text-dark">Online Followers Activity - Latest Week</h6>
          <small className="text-muted">
            Showing last {latestWeekDates.length} days
          </small>
        </div>

        <div className="heat-map-grid" style={{
          display: 'grid',
          gridTemplateColumns: `120px repeat(${latestWeekDates.length}, 1fr)`,
          gap: '2px',
          fontSize: '0.75rem'
        }}>
          {/* Header row */}
          <div style={{ padding: '8px', fontWeight: 'bold' }}>Time Range</div>
          {latestWeekDates.map(date => (
            <div key={date} style={{
              padding: '8px',
              textAlign: 'center',
              fontWeight: 'bold',
              fontSize: '0.7rem'
            }}>
              {formatDateShort(date)}
            </div>
          ))}

          {/* Data rows */}
          {timeRanges.map(timeRange => (
            <React.Fragment key={timeRange}>
              <div style={{
                padding: '8px',
                fontWeight: '500',
                backgroundColor: '#f8f9fa',
                display: 'flex',
                alignItems: 'center'
              }}>
                {timeRange}
              </div>
              {latestWeekDates.map(date => {
                const value = heatmapData[date]?.[timeRange] || 0;
                return (
                  <div
                    key={`${date}-${timeRange}`}
                    style={{
                      padding: '8px',
                      textAlign: 'center',
                      backgroundColor: getIntensityColor(value, maxValue),
                      border: '1px solid #dee2e6',
                      minHeight: '32px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: value > 0 ? 'help' : 'default'
                    }}
                    title={value > 0 ? `Date: ${formatDate(date)}, Activity: ${value}` : `Date: ${formatDate(date)}, No activity`}
                  >
                    {value > 0 ? value : ''}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>

        <div className="mt-2 d-flex align-items-center justify-content-end">
          <small className="text-muted me-2">Activity Level:</small>
          <div className="d-flex align-items-center">
            <small className="me-1">Low</small>
            <div style={{
              width: '60px',
              height: '12px',
              background: 'linear-gradient(to right, #f8f9fa, rgba(13, 110, 253, 0.9))',
              border: '1px solid #dee2e6'
            }}></div>
            <small className="ms-1">High</small>
          </div>
        </div>
      </div>
    );
  };

  // Follower Timeline Component with Pagination
  const FollowerTimelineTable = ({ followerTimeline }) => {
    if (!followerTimeline || !Array.isArray(followerTimeline) || followerTimeline.length === 0) {
      return (
        <Alert variant="info">
          <i className="bi bi-info-circle me-2"></i>
          No follower timeline data available.
        </Alert>
      );
    }

    // Reverse the order to show newest dates first
    const reversedTimeline = [...followerTimeline].reverse();

    const totalItems = reversedTimeline.length;
    const totalPages = Math.ceil(totalItems / followerTimelinePerPage);
    const startIndex = (followerTimelinePage - 1) * followerTimelinePerPage;
    const endIndex = startIndex + followerTimelinePerPage;
    const currentPageData = reversedTimeline.slice(startIndex, endIndex);

    const paginationItems = [];
    if (totalPages > 1) {
      // Add pagination controls
      for (let i = 1; i <= Math.min(totalPages, 5); i++) {
        paginationItems.push(
          <Pagination.Item
            key={i}
            active={i === followerTimelinePage}
            onClick={() => setFollowerTimelinePage(i)}
          >
            {i}
          </Pagination.Item>
        );
      }
    }

    return (
      <div>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="mb-0 text-dark">Complete Follower Changes</h6>
          <small className="text-muted">
            Showing {startIndex + 1}-{Math.min(endIndex, totalItems)} of {totalItems} days (newest first)
          </small>
        </div>

        <div className="table-responsive">
          <Table responsive striped hover size="sm" bordered>
            <thead>
              <tr>
                <th className="text-center">Date</th>
                <th className="text-center">Follower Count</th>
                <th className="text-center">Net Change</th>
                <th className="text-center">New Follows</th>
                <th className="text-center">Unfollows</th>
              </tr>
            </thead>
            <tbody>
              {currentPageData.map((day, index) => (
                <tr key={`${day.date}-${index}`}>
                  <td className="small text-center">{formatDate(day.date)}</td>
                  <td className="text-center">{formatNumber(day.real_follower_count)}</td>
                  <td className={`text-center ${day.change >= 0 ? 'text-success' : 'text-danger'}`}>
                    {day.change >= 0 ? '+' : ''}{day.change}
                  </td>
                  <td className="text-center text-success">
                    +{formatNumber(day.new_follows)}
                  </td>
                  <td className="text-center text-danger">
                    -{formatNumber(day.unfollows)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="d-flex justify-content-center mt-3">
            <Pagination size="sm">
              <Pagination.First
                onClick={() => setFollowerTimelinePage(1)}
                disabled={followerTimelinePage === 1}
              />
              <Pagination.Prev
                onClick={() => setFollowerTimelinePage(followerTimelinePage - 1)}
                disabled={followerTimelinePage === 1}
              />
              {paginationItems}
              <Pagination.Next
                onClick={() => setFollowerTimelinePage(followerTimelinePage + 1)}
                disabled={followerTimelinePage === totalPages}
              />
              <Pagination.Last
                onClick={() => setFollowerTimelinePage(totalPages)}
                disabled={followerTimelinePage === totalPages}
              />
            </Pagination>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Follower Timeline Charts */}
      {growth_analysis?.follower_timeline && growth_analysis.follower_timeline.length > 0 && (
        <Card className="mb-4">
          <Card.Header className="d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              <i className="bi bi-graph-up me-2"></i>
              Follower Trends Analysis
            </h5>
            <div className="btn-group" role="group" aria-label="Chart interval selector">
              <Button
                variant={chartInterval === 'daily' ? 'primary' : 'outline-primary'}
                size="sm"
                onClick={() => setChartInterval('daily')}
              >
                Daily
              </Button>
              <Button
                variant={chartInterval === 'weekly' ? 'primary' : 'outline-primary'}
                size="sm"
                onClick={() => setChartInterval('weekly')}
              >
                Weekly
              </Button>
              <Button
                variant={chartInterval === 'monthly' ? 'primary' : 'outline-primary'}
                size="sm"
                onClick={() => setChartInterval('monthly')}
              >
                Monthly
              </Button>
            </div>
          </Card.Header>
          <Card.Body>
            <div className="follower-chart-container">
              <Row>
              {/* Real Follower Count Over Time - NEW CHART */}
              <Col lg={6} className="mb-4">
                <FollowerTimelineChart
                  data={getChartDataByInterval(enrichedTimeline, chartInterval)}
                  dataKey="real_follower_count"
                  dateKey={getDateKeyByInterval(chartInterval)}
                  title={`Follower Count Over Time (${chartInterval.charAt(0).toUpperCase() + chartInterval.slice(1)})`}
                  color="#6f42c1"
                  formatter={(value) => value.toLocaleString()}
                  areaChart={true}
                  gradientId="realFollowerCountGradient"
                  interval={chartInterval}
                />
              </Col>

              {/* New Follows Chart */}
              <Col lg={6} className="mb-4">
                <FollowerTimelineChart
                  data={getChartDataByInterval(growth_analysis.follower_timeline, chartInterval)}
                  dataKey="new_follows"
                  dateKey={getDateKeyByInterval(chartInterval)}
                  title={`New Followers (${chartInterval === 'daily' ? 'Per Day' : chartInterval === 'weekly' ? 'Per Week' : 'Per Month'})`}
                  color="#198754"
                  formatter={(value) => `+${value.toLocaleString()}`}
                  areaChart={true}
                  gradientId="newFollowsGradient"
                  interval={chartInterval}
                />
              </Col>

              {/* Unfollows Chart */}
              <Col lg={6} className="mb-4">
                <FollowerTimelineChart
                  data={getChartDataByInterval(growth_analysis.follower_timeline, chartInterval)}
                  dataKey="unfollows"
                  dateKey={getDateKeyByInterval(chartInterval)}
                  title={`Unfollows (${chartInterval === 'daily' ? 'Per Day' : chartInterval === 'weekly' ? 'Per Week' : 'Per Month'})`}
                  color="#dc3545"
                  formatter={(value) => `-${value.toLocaleString()}`}
                  areaChart={true}
                  gradientId="unfollowsGradient"
                  interval={chartInterval}
                />
              </Col>

              {/* Net Change Chart */}
              <Col lg={6} className="mb-4">
                <FollowerTimelineChart
                  data={getChartDataByInterval(growth_analysis.follower_timeline, chartInterval)}
                  dataKey="change"
                  dateKey={getDateKeyByInterval(chartInterval)}
                  title={`Net Change (${chartInterval === 'daily' ? 'Daily' : chartInterval === 'weekly' ? 'Weekly' : 'Monthly'})`}
                  color="#6c757d"
                  formatter={(value) => value >= 0 ? `+${value.toLocaleString()}` : value.toLocaleString()}
                  showReferenceLine={true}
                  referenceValue={0}
                  interval={chartInterval}
                />
              </Col>
            </Row>
            </div>
          </Card.Body>
        </Card>
      )}

      <Row>
        {/* Growth Analysis - Uses frontend-calculated weekly stats to match the graph */}
        {weeklyStats && (
          <Col md={6} className="mb-4">
            <Card>
              <Card.Header className="d-flex justify-content-between align-items-center">
                <h6 className="mb-0">Weekly Growth</h6>
                {weeklyStats.daysInWeek < 7 && (
                  <Badge bg="warning" className="small">
                    {weeklyStats.daysInWeek} days
                  </Badge>
                )}
              </Card.Header>
              <Card.Body>
                <div className="text-center">
                  {/* New Followers */}
                  <h3 className="text-success">
                    +{formatNumber(weeklyStats.new_follows)}
                  </h3>
                  <small className="text-muted">New Followers</small>

                  {/* Week-over-week comparison */}
                  {weeklyStats.percentageChange !== null && (
                    <>
                      <br />
                      <Badge bg={weeklyStats.percentageChange >= 0 ? 'success' : 'danger'}>
                        {weeklyStats.percentageChange >= 0 ? '+' : ''}
                        {formatPercentage(weeklyStats.percentageChange)} vs prev week
                      </Badge>
                    </>
                  )}

                  {/* Additional stats */}
                  <div className="mt-3 pt-3 border-top">
                    <Row className="text-center">
                      <Col xs={6}>
                        <div className="text-danger">
                          <strong>-{formatNumber(weeklyStats.unfollows)}</strong>
                        </div>
                        <small className="text-muted">Unfollows</small>
                      </Col>
                      <Col xs={6}>
                        <div className={weeklyStats.net_change >= 0 ? 'text-success' : 'text-danger'}>
                          <strong>
                            {weeklyStats.net_change >= 0 ? '+' : ''}
                            {formatNumber(weeklyStats.net_change)}
                          </strong>
                        </div>
                        <small className="text-muted">Net Change</small>
                      </Col>
                    </Row>
                  </div>

                  {/* Week label */}
                  {weeklyStats.weekLabel && (
                    <div className="mt-2">
                      <small className="text-muted">
                        <i className="bi bi-calendar3 me-1"></i>
                        {weeklyStats.weekLabel}
                      </small>
                    </div>
                  )}
                </div>
              </Card.Body>
            </Card>
          </Col>
        )}

        {/* Activity Patterns */}
        {activity_patterns && (
          <Col md={6} className="mb-4">
            <Card>
              <Card.Header>
                <h6 className="mb-0">Activity Insights</h6>
              </Card.Header>
              <Card.Body>
                {activity_patterns.profile_activity?.profile_views && (
                  <div className="mb-3">
                    <div className="d-flex justify-content-between">
                      <span>Profile Views:</span>
                      <strong>{formatNumber(activity_patterns.profile_activity.profile_views.profile_views?.total)}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Website Clicks:</span>
                      <strong>{formatNumber(activity_patterns.profile_activity.profile_views.website_clicks?.total)}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span>Profile Link Taps:</span>
                      <strong>{formatNumber(activity_patterns.profile_activity.profile_views.profile_links_taps?.total)}</strong>
                    </div>
                  </div>
                )}

                {activity_patterns.online_followers?.peak_hours_validated && activity_patterns.online_followers.peak_hours_validated.length > 0 ? (
                  <div>
                    <h6>Peak Hours</h6>
                    <div className="d-flex flex-wrap peak-hours-container">
                      {activity_patterns.online_followers.peak_hours_validated.map((item, index) => (
                        <Badge key={`hour-${index}`} bg="info" className="me-1 mb-1" title={`Score: ${item.score.toFixed(1)}`}>
                          {item.timeRange}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <h6>Peak Hours</h6>
                    <small className="text-muted">No peak hours data available</small>
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        )}
      </Row>

      {/* Online Followers Heat Map */}
      {activity_patterns?.online_followers?.heatmap && (
        <Card className="mb-4">
          <Card.Header>
            <h6 className="mb-0">
              <i className="bi bi-grid-3x3-gap me-2"></i>
              Follower Activity Heat Map
            </h6>
          </Card.Header>
          <Card.Body>
            <OnlineFollowersHeatMap heatmapData={activity_patterns.online_followers.heatmap} />
          </Card.Body>
        </Card>
      )}

      {/* Complete Follower Timeline */}
      {growth_analysis?.follower_timeline && (
        <Card className="mb-4">
          <Card.Header>
            <h6 className="mb-0">
              <i className="bi bi-graph-up me-2"></i>
              Follower Timeline
            </h6>
          </Card.Header>
          <Card.Body>
            <FollowerTimelineTable followerTimeline={enrichedTimeline} />
          </Card.Body>
        </Card>
      )}
    </>
  );
};

export default GrowthAnalysisTab;
