import React, { useMemo } from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { Card } from 'react-bootstrap';
import { extendDataToToday } from '../../utils/chartDataUtils';

const PostFrequencyChart = ({
  data,
  interval = 'weekly',
  height = 350,
  showGrid = true
}) => {
  // Extend data to today's date
  const extendedData = useMemo(() => {
    return extendDataToToday(data, 'period', interval);
  }, [data, interval]);

  // Chart colors
  const chartColors = {
    postCount: '#6c757d',     // Gray for bars
    engagement: '#198754',    // Green for engagement line
    reach: '#0dcaf0',         // Cyan for reach line
    value: '#ffc107'          // Yellow for value line
  };

  // Calculate average post count for reference line (excluding null values)
  const avgPostCount = data && data.length > 0
    ? data.filter(d => d.post_count !== null).reduce((sum, d) => sum + (d.post_count || 0), 0) / data.filter(d => d.post_count !== null).length
    : 0;

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border rounded shadow-sm">
          <p className="mb-2 fw-bold small">{label}</p>
          {payload.map((entry, index) => {
            let displayValue = entry.value;
            let suffix = '';
            
            if (entry.dataKey === 'avg_engagement_rate') {
              suffix = '%';
            } else if (entry.dataKey === 'total_value') {
              displayValue = `€${entry.value.toFixed(2)}`;
            } else if (entry.dataKey === 'avg_reach') {
              displayValue = entry.value.toLocaleString();
            }
            
            return (
              <p key={index} className="mb-1 small" style={{ color: entry.color }}>
                <span className="fw-semibold">{entry.name}:</span> {displayValue}{suffix}
              </p>
            );
          })}
          {payload[0]?.payload?.total_views && (
            <p className="mb-0 small text-muted">
              Total Views: {payload[0].payload.total_views.toLocaleString()}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  // Format Y-axis values
  const formatLeftYAxis = (value) => {
    return value; // Post count as integer
  };

  const formatRightYAxis = (value) => {
    return `${value}%`; // Engagement rate as percentage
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
                borderRadius: entry.type === 'line' ? '50%' : '2px'
              }}
            />
            {entry.value.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
          </span>
        ))}
      </div>
    );
  };

  // Calculate correlation coefficient
  const calculateCorrelation = () => {
    if (!data || data.length < 2) return null;
    
    const x = data.map(d => d.post_count || 0);
    const y = data.map(d => parseFloat(d.avg_engagement_rate) || 0);
    
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((total, xi, i) => total + xi * y[i], 0);
    const sumX2 = x.reduce((total, xi) => total + xi * xi, 0);
    const sumY2 = y.reduce((total, yi) => total + yi * yi, 0);
    
    const correlation = (n * sumXY - sumX * sumY) / 
      Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    
    return isNaN(correlation) ? 0 : correlation;
  };

  const correlation = calculateCorrelation();

  return (
    <Card className="h-100">
      <Card.Header className="bg-light d-flex justify-content-between align-items-center">
        <h6 className="mb-0 d-flex align-items-center">
          <i className="bi bi-calendar-week me-2"></i>
          Post Frequency vs Performance ({interval.charAt(0).toUpperCase() + interval.slice(1)})
        </h6>
        {correlation !== null && (
          <small className="text-muted">
            Correlation: <strong className={correlation > 0 ? 'text-success' : 'text-danger'}>
              {(correlation * 100).toFixed(1)}%
            </strong>
          </small>
        )}
      </Card.Header>
      <Card.Body>
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart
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
              yAxisId="left"
              tickFormatter={formatLeftYAxis}
              tick={{ fontSize: 11 }}
              stroke="#666"
              label={{ value: 'Post Count', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
            />
            
            <YAxis 
              yAxisId="right"
              orientation="right"
              tickFormatter={formatRightYAxis}
              tick={{ fontSize: 11 }}
              stroke="#198754"
              label={{ value: 'Engagement Rate (%)', angle: 90, position: 'insideRight', style: { fontSize: 11 } }}
            />
            
            <Tooltip content={<CustomTooltip />} />
            <Legend content={renderLegend} />
            
            {/* Reference line for average post count */}
            <ReferenceLine 
              yAxisId="left"
              y={avgPostCount} 
              stroke="#6c757d" 
              strokeDasharray="3 3"
              opacity={0.5}
            />
            
            {/* Bar for post count */}
            <Bar 
              yAxisId="left"
              dataKey="post_count" 
              fill={chartColors.postCount}
              opacity={0.7}
              name="post_count"
            />
            
            {/* Line for engagement rate */}
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="avg_engagement_rate"
              stroke={chartColors.engagement}
              strokeWidth={2}
              dot={{ r: 4 }}
              activeDot={{ r: 6 }}
              name="avg_engagement_rate"
            />
            
            {/* Optional: Line for average reach */}
            {data && data[0]?.avg_reach !== undefined && (
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="avg_reach"
                stroke={chartColors.reach}
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                name="avg_reach"
                opacity={0}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
        
        {/* Insights section */}
        <div className="mt-3 p-2 bg-light rounded">
          <div className="row text-center">
            <div className="col-4">
              <small className="text-muted d-block">Avg Posts/{interval}</small>
              <strong>{avgPostCount.toFixed(1)}</strong>
            </div>
            <div className="col-4">
              <small className="text-muted d-block">Best Frequency</small>
              <strong>
                {data && data.length > 0 
                  ? data.reduce((best, current) => 
                      parseFloat(current.avg_engagement_rate) > parseFloat(best.avg_engagement_rate) 
                        ? current 
                        : best
                    ).post_count
                  : 0} posts
              </strong>
            </div>
            <div className="col-4">
              <small className="text-muted d-block">Peak Engagement</small>
              <strong className="text-success">
                {data && data.length > 0 
                  ? Math.max(...data.map(d => parseFloat(d.avg_engagement_rate) || 0)).toFixed(2)
                  : 0}%
              </strong>
            </div>
          </div>
          
          {/* Correlation insight */}
          {correlation !== null && (
            <div className="text-center mt-2">
              <small className="text-muted">
                {Math.abs(correlation) < 0.3 
                  ? "📊 Weak correlation between post frequency and engagement"
                  : correlation > 0
                    ? "📈 Higher post frequency correlates with better engagement"
                    : "📉 Higher post frequency correlates with lower engagement"}
              </small>
            </div>
          )}
        </div>
      </Card.Body>
    </Card>
  );
};

export default PostFrequencyChart;