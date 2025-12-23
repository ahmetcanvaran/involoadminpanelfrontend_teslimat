import React, { useMemo } from 'react';
import {
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { Card } from 'react-bootstrap';
import { extendDataToToday } from '../../utils/chartDataUtils';

const MediaEngagementChart = ({
  data,
  interval = 'daily',
  height = 350,
  showGrid = true,
  selectedMetrics = ['likes', 'comments', 'saves', 'shares']
}) => {
  // Extend data to today's date
  const dateKey = interval === 'daily' ? 'date' : 'period';
  const extendedData = useMemo(() => {
    return extendDataToToday(data, dateKey, interval);
  }, [data, dateKey, interval]);

  // Custom colors for each metric
  const metricColors = {
    likes: '#dc3545',      // Red
    comments: '#0dcaf0',   // Cyan
    saves: '#ffc107',      // Yellow
    shares: '#6f42c1',     // Purple
    engagement_rate: '#198754' // Green
  };

  // Format X-axis based on interval
  const formatXAxis = (tickItem) => {
    if (interval === 'weekly' || interval === 'monthly') {
      return tickItem; // Already formatted in data
    }
    
    // For daily, format as DD/MM
    try {
      const date = new Date(tickItem);
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      return `${day}/${month}`;
    } catch (error) {
      return tickItem;
    }
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded shadow-sm">
          <p className="mb-2 fw-bold small">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="mb-1 small" style={{ color: entry.color }}>
              <span className="fw-semibold">{entry.name}:</span> {
                entry.dataKey === 'engagement_rate' 
                  ? `${entry.value}%`
                  : entry.value.toLocaleString()
              }
            </p>
          ))}
          {payload[0]?.payload?.post_count && (
            <p className="mb-0 small text-muted">
              Posts: {payload[0].payload.post_count}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  // Format Y-axis values
  const formatYAxis = (value) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return value;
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
            {entry.value.charAt(0).toUpperCase() + entry.value.slice(1).replace('_', ' ')}
          </span>
        ))}
      </div>
    );
  };

  return (
    <Card className="h-100">
      <Card.Header className="bg-light">
        <h6 className="mb-0 d-flex align-items-center">
          <i className="bi bi-activity me-2"></i>
          Engagement Timeline ({interval.charAt(0).toUpperCase() + interval.slice(1)})
        </h6>
      </Card.Header>
      <Card.Body>
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart
            data={extendedData}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
            <XAxis 
              dataKey={interval === 'daily' ? 'date' : 'period'}
              tickFormatter={formatXAxis}
              tick={{ fontSize: 11 }}
              stroke="#666"
            />
            <YAxis 
              yAxisId="left"
              tickFormatter={formatYAxis}
              tick={{ fontSize: 11 }}
              stroke="#666"
              label={{ value: 'Engagement Count', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
            />
            <YAxis 
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 11 }}
              stroke="#198754"
              label={{ value: 'Engagement Rate (%)', angle: 90, position: 'insideRight', style: { fontSize: 11 } }}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend content={renderLegend} />
            
            {/* Engagement metrics as lines */}
            {selectedMetrics.includes('likes') && (
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="likes"
                stroke={metricColors.likes}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                name="likes"
              />
            )}
            {selectedMetrics.includes('comments') && (
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="comments"
                stroke={metricColors.comments}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                name="comments"
              />
            )}
            {selectedMetrics.includes('saves') && (
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="saves"
                stroke={metricColors.saves}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                name="saves"
              />
            )}
            {selectedMetrics.includes('shares') && (
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="shares"
                stroke={metricColors.shares}
                strokeWidth={2}
                dot={{ r: 3 }}
                activeDot={{ r: 5 }}
                name="shares"
              />
            )}
            
            {/* Engagement rate as line on right axis */}
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="engagement_rate"
              stroke={metricColors.engagement_rate}
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
              name="engagement_rate"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </Card.Body>
    </Card>
  );
};

export default MediaEngagementChart;