import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
  ReferenceLine
} from 'recharts';
import { Card } from 'react-bootstrap';
import { extendDataToToday } from '../../utils/chartDataUtils';

const FollowerTimelineChart = ({
  data,
  dataKey,
  dateKey = 'date',
  title,
  color = '#0d6efd',
  formatter = (value) => value.toLocaleString(),
  height = 300,
  showGrid = true,
  areaChart = false,
  showReferenceLine = false,
  referenceValue = 0,
  gradientId = null,
  interval = 'daily'
}) => {
  // Extend data to today's date
  const extendedData = useMemo(() => {
    return extendDataToToday(data, dateKey, interval);
  }, [data, dateKey, interval]);

  // Format date for display based on interval
  const formatXAxis = (tickItem) => {
    // For weekly and monthly intervals, the label is already formatted
    if (interval === 'weekly' || interval === 'monthly') {
      return tickItem;
    }
    
    // For daily interval, format as DD-MM
    try {
      const date = new Date(tickItem);
      const day = date.getDate().toString().padStart(2, '0');
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      return `${day}-${month}`;
    } catch (error) {
      return tickItem;
    }
  };

  // Custom tooltip to show full date and formatted value
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      let displayLabel = label;
      
      // For weekly/monthly intervals, use the pre-formatted label
      if (interval === 'weekly' || interval === 'monthly') {
        displayLabel = label;
      } else {
        // For daily, format the date
        try {
          const date = new Date(label);
          displayLabel = date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          });
        } catch (error) {
          displayLabel = label;
        }
      }
      
      return (
        <div className="bg-white p-2 border rounded shadow-sm">
          <p className="mb-1 fw-bold small">{displayLabel}</p>
          <p className="mb-0 small" style={{ color: payload[0].color }}>
            {`${payload[0].name}: ${formatter(payload[0].value)}`}
          </p>
        </div>
      );
    }
    return null;
  };

  // Custom label formatter for Y-axis
  const formatYAxis = (value) => {
    if (Math.abs(value) >= 1000) {
      return `${(value / 1000).toFixed(1)}k`;
    }
    return value;
  };

  // Determine stroke color based on data type
  const getStrokeColor = () => {
    if (dataKey === 'change') {
      // For change chart, use dynamic color based on overall trend
      const hasNegative = data.some(d => d[dataKey] < 0);
      return hasNegative ? '#dc3545' : '#198754';
    }
    if (dataKey === 'unfollows') {
      return '#dc3545'; // Red for unfollows
    }
    if (dataKey === 'new_follows') {
      return '#198754'; // Green for new follows
    }
    return color; // Default color for follower_count
  };

  const strokeColor = getStrokeColor();

  return (
    <Card className="h-100">
      <Card.Header className="bg-light">
        <h6 className="mb-0 d-flex align-items-center">
          <i className="bi bi-graph-up me-2"></i>
          {title}
        </h6>
      </Card.Header>
      <Card.Body>
        <ResponsiveContainer width="100%" height={height}>
          {areaChart ? (
            <AreaChart
              data={extendedData}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              {gradientId && (
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={strokeColor} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={strokeColor} stopOpacity={0}/>
                  </linearGradient>
                </defs>
              )}
              {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
              <XAxis 
                dataKey={dateKey} 
                tickFormatter={formatXAxis}
                tick={{ fontSize: 12 }}
                stroke="#666"
              />
              <YAxis 
                tickFormatter={formatYAxis}
                tick={{ fontSize: 12 }}
                stroke="#666"
              />
              <Tooltip content={<CustomTooltip />} />
              {showReferenceLine && dataKey === 'change' && (
                <ReferenceLine y={referenceValue} stroke="#666" strokeDasharray="3 3" />
              )}
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={strokeColor}
                strokeWidth={2}
                fill={gradientId ? `url(#${gradientId})` : strokeColor}
                fillOpacity={gradientId ? 1 : 0.1}
                name={title}
                animationDuration={1000}
              />
            </AreaChart>
          ) : (
            <LineChart
              data={extendedData}
              margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
            >
              {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
              <XAxis 
                dataKey={dateKey} 
                tickFormatter={formatXAxis}
                tick={{ fontSize: 12 }}
                stroke="#666"
              />
              <YAxis 
                tickFormatter={formatYAxis}
                tick={{ fontSize: 12 }}
                stroke="#666"
              />
              <Tooltip content={<CustomTooltip />} />
              {showReferenceLine && dataKey === 'change' && (
                <ReferenceLine y={referenceValue} stroke="#666" strokeDasharray="3 3" />
              )}
              <Line
                type="monotone"
                dataKey={dataKey}
                stroke={strokeColor}
                strokeWidth={2}
                dot={{ fill: strokeColor, strokeWidth: 1, r: 3 }}
                activeDot={{ r: 5 }}
                name={title}
                animationDuration={1000}
              />
            </LineChart>
          )}
        </ResponsiveContainer>
      </Card.Body>
    </Card>
  );
};

export default FollowerTimelineChart;