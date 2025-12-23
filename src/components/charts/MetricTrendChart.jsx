import React from 'react';
import {
  ComposedChart,
  Line,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { Card, Badge, Alert } from 'react-bootstrap';

const MetricTrendChart = ({
  trendData,
  title,
  color = '#0d6efd',
  height = 300,
  metricName = 'value'
}) => {
  // If no data or null, show message
  if (!trendData || !trendData.raw_data || trendData.raw_data.length === 0) {
    return (
      <Card className="h-100">
        <Card.Header className="bg-light">
          <h6 className="mb-0 d-flex align-items-center">
            <i className="bi bi-graph-up me-2"></i>
            {title}
          </h6>
        </Card.Header>
        <Card.Body>
          <Alert variant="info" className="mb-0">
            <i className="bi bi-info-circle me-2"></i>
            Insufficient data available for trend analysis
          </Alert>
        </Card.Body>
      </Card>
    );
  }

  const { raw_data, slope, intercept, equation, data_points_count } = trendData;

  // Sort raw data by days (ascending order) and transform to chart format
  const chartData = [...raw_data]
    .sort((a, b) => a[0] - b[0]) // Sort by days (first element) in ascending order
    .map(([days, value]) => ({
      days: days,
      actual: value,
      trend: slope * days + intercept
    }));

  // Determine trend status
  const getTrendStatus = () => {
    if (slope > 0.1) return { text: 'Growing', variant: 'success', icon: 'bi-arrow-up-circle-fill' };
    if (slope < -0.1) return { text: 'Declining', variant: 'danger', icon: 'bi-arrow-down-circle-fill' };
    return { text: 'Stagnant', variant: 'secondary', icon: 'bi-dash-circle' };
  };

  const status = getTrendStatus();

  // Format value for display
  const formatValue = (value) => {
    if (!value && value !== 0) return 'N/A';
    if (Math.abs(value) >= 1000000) return `${(value / 1000000).toFixed(2)}M`;
    if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(2)}K`;
    return value.toFixed(2);
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-2 border rounded shadow-sm">
          <p className="mb-1 small fw-bold">Day {payload[0].payload.days.toFixed(1)}</p>
          <p className="mb-0 small" style={{ color: color }}>
            Actual: {formatValue(payload[0].payload.actual)}
          </p>
          <p className="mb-0 small text-muted">
            Trend: {formatValue(payload[0].payload.trend)}
          </p>
        </div>
      );
    }
    return null;
  };

  // Format Y-axis
  const formatYAxis = (value) => {
    if (Math.abs(value) >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toFixed(0);
  };

  return (
    <Card className="h-100">
      <Card.Header className="bg-light">
        <div className="d-flex justify-content-between align-items-center">
          <h6 className="mb-0 d-flex align-items-center">
            <i className="bi bi-graph-up me-2"></i>
            {title}
          </h6>
          <Badge bg={status.variant} className="d-flex align-items-center">
            <i className={`bi ${status.icon} me-1`}></i>
            {status.text}
          </Badge>
        </div>
      </Card.Header>
      <Card.Body>
        {/* Equation and stats */}
        <div className="mb-3 p-2 bg-light rounded">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <div>
              <small className="text-muted d-block">Linear Regression</small>
              <code className="text-primary">{equation}</code>
            </div>
            <div className="text-end">
              <small className="text-muted d-block">Data Points</small>
              <strong>{data_points_count}</strong>
            </div>
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <div>
              <small className="text-muted d-block">Daily Change Rate</small>
              <strong className={slope > 0 ? 'text-success' : slope < 0 ? 'text-danger' : 'text-secondary'}>
                {slope > 0 ? '+' : ''}{formatValue(slope)}/day
              </strong>
            </div>
            <div className="text-end">
              <small className="text-muted d-block">Starting Value (Day 0)</small>
              <strong>{formatValue(intercept)}</strong>
            </div>
          </div>
        </div>

        {/* Chart */}
        <ResponsiveContainer width="100%" height={height}>
          <ComposedChart
            data={chartData}
            margin={{ top: 10, right: 30, left: 0, bottom: 20 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
            <XAxis
              dataKey="days"
              type="number"
              domain={['dataMin', 'dataMax']}
              label={{ value: 'Days since earliest data', position: 'insideBottom', offset: -10, fontSize: 12 }}
              tick={{ fontSize: 12 }}
              stroke="#666"
              tickFormatter={(value) => value.toFixed(0)}
            />
            <YAxis
              tickFormatter={formatYAxis}
              tick={{ fontSize: 12 }}
              stroke="#666"
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />

            {/* Actual data points as scatter plot */}
            <Scatter
              dataKey="actual"
              fill={color}
              name="Actual Data"
              shape="circle"
            />

            {/* Trend line */}
            <Line
              type="monotone"
              dataKey="trend"
              stroke="#666"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              name="Trend Line"
              animationDuration={1000}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </Card.Body>
    </Card>
  );
};

export default MetricTrendChart;
