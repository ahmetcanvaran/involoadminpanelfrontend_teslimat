import React, { useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Line
} from 'recharts';
import { Card } from 'react-bootstrap';
import { extendDataToToday } from '../../utils/chartDataUtils';

const MediaValueChart = ({
  data,
  interval = 'daily',
  height = 350,
  showGrid = true,
  currency = '€'
}) => {
  // Extend data to today's date
  const dateKey = interval === 'daily' ? 'date' : 'period';
  const extendedData = useMemo(() => {
    return extendDataToToday(data, dateKey, interval);
  }, [data, dateKey, interval]);

  // Content type colors
  const contentColors = {
    feed: '#0d6efd',      // Blue
    reels: '#198754',     // Green
    carousel: '#fd7e14',  // Orange
    total: '#6c757d'      // Gray
  };

  // Format X-axis based on interval
  const formatXAxis = (tickItem) => {
    if (interval === 'weekly' || interval === 'monthly') {
      return tickItem;
    }
    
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
      const total = payload.reduce((sum, entry) => {
        if (entry.dataKey !== 'total_value') {
          return sum + (entry.value || 0);
        }
        return sum;
      }, 0);

      return (
        <div className="bg-white p-3 border rounded shadow-sm">
          <p className="mb-2 fw-bold small">{label}</p>
          {payload
            .filter(entry => entry.dataKey !== 'total_value' && entry.value > 0)
            .map((entry, index) => (
              <p key={index} className="mb-1 small" style={{ color: entry.color }}>
                <span className="fw-semibold">{entry.name}:</span> {currency}{entry.value.toFixed(2)}
              </p>
            ))}
          <hr className="my-2" />
          <p className="mb-0 small fw-bold">
            Total: {currency}{total.toFixed(2)}
          </p>
        </div>
      );
    }
    return null;
  };

  // Format Y-axis values
  const formatYAxis = (value) => {
    if (value >= 1000) {
      return `${currency}${(value / 1000).toFixed(1)}K`;
    }
    return `${currency}${value}`;
  };

  // Custom legend
  const renderLegend = (props) => {
    const { payload } = props;
    return (
      <div className="d-flex flex-wrap justify-content-center mt-2">
        {payload
          .filter(entry => entry.value !== 'total_value')
          .map((entry, index) => (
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
              {entry.value.charAt(0).toUpperCase() + entry.value.slice(1).replace('_value', '')}
            </span>
          ))}
      </div>
    );
  };

  return (
    <Card className="h-100">
      <Card.Header className="bg-light">
        <h6 className="mb-0 d-flex align-items-center">
          <i className="bi bi-currency-euro me-2"></i>
          Content Value Timeline ({interval.charAt(0).toUpperCase() + interval.slice(1)})
        </h6>
      </Card.Header>
      <Card.Body>
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart
            data={extendedData}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="feedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={contentColors.feed} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={contentColors.feed} stopOpacity={0.3}/>
              </linearGradient>
              <linearGradient id="reelsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={contentColors.reels} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={contentColors.reels} stopOpacity={0.3}/>
              </linearGradient>
            </defs>
            
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />}
            
            <XAxis 
              dataKey={interval === 'daily' ? 'date' : 'period'}
              tickFormatter={formatXAxis}
              tick={{ fontSize: 11 }}
              stroke="#666"
            />
            
            <YAxis 
              tickFormatter={formatYAxis}
              tick={{ fontSize: 11 }}
              stroke="#666"
              label={{ value: 'Content Value', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
            />
            
            <Tooltip content={<CustomTooltip />} />
            <Legend content={renderLegend} />
            
            {/* Stacked areas for each content type */}
            <Area
              type="monotone"
              dataKey="feed_value"
              stackId="1"
              stroke={contentColors.feed}
              fill="url(#feedGradient)"
              name="feed_value"
            />
            <Area
              type="monotone"
              dataKey="reels_value"
              stackId="1"
              stroke={contentColors.reels}
              fill="url(#reelsGradient)"
              name="reels_value"
            />
            
            {/* Total value line (optional overlay) */}
            <Line
              type="monotone"
              dataKey="total_value"
              stroke={contentColors.total}
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={false}
              name="total_value"
              opacity={0}
            />
          </AreaChart>
        </ResponsiveContainer>
        
        {/* Summary stats */}
        {data && data.length > 0 && (
          <div className="mt-3 d-flex justify-content-around text-center">
            <div>
              <small className="text-muted d-block">Total Value</small>
              <strong className="text-success">
                {currency}{data.filter(d => d.total_value !== null).reduce((sum, d) => sum + (d.total_value || 0), 0).toFixed(2)}
              </strong>
            </div>
            <div>
              <small className="text-muted d-block">Average Daily</small>
              <strong>
                {currency}{(data.filter(d => d.total_value !== null).reduce((sum, d) => sum + (d.total_value || 0), 0) / data.filter(d => d.total_value !== null).length).toFixed(2)}
              </strong>
            </div>
            <div>
              <small className="text-muted d-block">Peak Day</small>
              <strong>
                {currency}{Math.max(...data.filter(d => d.total_value !== null).map(d => d.total_value || 0)).toFixed(2)}
              </strong>
            </div>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default MediaValueChart;