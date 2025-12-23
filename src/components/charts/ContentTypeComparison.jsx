import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';
import { Card } from 'react-bootstrap';
import { extendDataToToday } from '../../utils/chartDataUtils';

const ContentTypeComparison = ({
  data,
  interval = 'weekly',
  height = 350,
  showGrid = true
}) => {
  // Extend data to today's date
  const extendedData = useMemo(() => {
    return extendDataToToday(data, 'period', interval);
  }, [data, interval]);

  // Content type colors
  const contentColors = {
    feed: '#0d6efd',      // Blue
    reels: '#198754'      // Green
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded shadow-sm">
          <p className="mb-2 fw-bold small">{label}</p>
          <div className="row">
            {payload.map((entry, index) => {
              const contentType = entry.dataKey.replace('_engagement', '');
              const countKey = `${contentType}_count`;
              const viewsKey = `${contentType}_views`;
              const count = entry.payload[countKey] || 0;
              const views = entry.payload[viewsKey] || 0;
              
              if (count === 0) return null;
              
              return (
                <div key={index} className="col-12 mb-2">
                  <p className="mb-0 small fw-semibold" style={{ color: entry.color }}>
                    {contentType.charAt(0).toUpperCase() + contentType.slice(1)}
                  </p>
                  <p className="mb-0 small">Engagement: {entry.value}%</p>
                  <p className="mb-0 small">Posts: {count}</p>
                  <p className="mb-0 small">Views: {views.toLocaleString()}</p>
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    return null;
  };

  // Format Y-axis values
  const formatYAxis = (value) => {
    return `${value}%`;
  };

  // Custom legend
  const renderLegend = (props) => {
    const { payload } = props;
    return (
      <div className="d-flex flex-wrap justify-content-center mt-2">
        {payload.map((entry, index) => (
          <span key={`item-${index}`} className="mx-2 small">
            <span 
              style={{ 
                display: 'inline-block',
                width: '12px',
                height: '12px',
                backgroundColor: entry.color,
                marginRight: '5px',
                borderRadius: '2px'
              }}
            />
            {entry.value.replace('_engagement', '').charAt(0).toUpperCase() + 
             entry.value.replace('_engagement', '').slice(1)}
          </span>
        ))}
      </div>
    );
  };

  // Calculate totals for summary
  const calculateTotals = () => {
    if (!data || data.length === 0) return { feed: 0, reels: 0 };

    const totals = {
      feed: { engagement: 0, count: 0, views: 0 },
      reels: { engagement: 0, count: 0, views: 0 }
    };

    data.forEach(period => {
      totals.feed.engagement += parseFloat(period.feed_engagement || 0) * (period.feed_count || 0);
      totals.feed.count += period.feed_count || 0;
      totals.feed.views += period.feed_views || 0;

      totals.reels.engagement += parseFloat(period.reels_engagement || 0) * (period.reels_count || 0);
      totals.reels.count += period.reels_count || 0;
      totals.reels.views += period.reels_views || 0;
    });

    // Calculate averages
    Object.keys(totals).forEach(type => {
      if (totals[type].count > 0) {
        totals[type].avgEngagement = (totals[type].engagement / totals[type].count).toFixed(2);
      } else {
        totals[type].avgEngagement = 0;
      }
    });

    return totals;
  };

  const totals = calculateTotals();

  return (
    <Card className="h-100">
      <Card.Header className="bg-light">
        <h6 className="mb-0 d-flex align-items-center">
          <i className="bi bi-bar-chart me-2"></i>
          Content Type Performance ({interval.charAt(0).toUpperCase() + interval.slice(1)})
        </h6>
      </Card.Header>
      <Card.Body>
        <ResponsiveContainer width="100%" height={height}>
          <BarChart
            data={extendedData}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
            
            <XAxis 
              dataKey="period"
              tick={{ fontSize: 11 }}
              stroke="#666"
            />
            
            <YAxis 
              tickFormatter={formatYAxis}
              tick={{ fontSize: 11 }}
              stroke="#666"
              label={{ value: 'Engagement Rate', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
            />
            
            <Tooltip content={<CustomTooltip />} />
            <Legend content={renderLegend} />
            
            {/* Bars for each content type */}
            <Bar
              dataKey="feed_engagement"
              fill={contentColors.feed}
              name="feed_engagement"
            />
            <Bar
              dataKey="reels_engagement"
              fill={contentColors.reels}
              name="reels_engagement"
            />
          </BarChart>
        </ResponsiveContainer>
        
        {/* Summary statistics */}
        <div className="mt-3">
          <div className="row text-center">
            <div className="col-6">
              <div className="border rounded p-2">
                <i className="bi bi-image" style={{ color: contentColors.feed }}></i>
                <small className="d-block text-muted">Feed</small>
                <strong style={{ color: contentColors.feed }}>
                  {totals.feed.avgEngagement}%
                </strong>
                <small className="d-block text-muted">
                  {totals.feed.count} posts
                </small>
              </div>
            </div>
            <div className="col-6">
              <div className="border rounded p-2">
                <i className="bi bi-play-circle" style={{ color: contentColors.reels }}></i>
                <small className="d-block text-muted">Reels</small>
                <strong style={{ color: contentColors.reels }}>
                  {totals.reels.avgEngagement}%
                </strong>
                <small className="d-block text-muted">
                  {totals.reels.count} posts
                </small>
              </div>
            </div>
          </div>
        </div>
      </Card.Body>
    </Card>
  );
};

export default ContentTypeComparison;