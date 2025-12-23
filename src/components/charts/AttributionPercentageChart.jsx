import React, { useMemo } from 'react';
import {
  BarChart,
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

const AttributionPercentageChart = ({
  data,
  interval = 'daily',
  height = 350,
  showGrid = true
}) => {
  // Extend data to today's date
  const extendedData = useMemo(() => {
    return extendDataToToday(data, 'date', interval);
  }, [data, interval]);

  // Attribution colors (same as main chart)
  const attributionColors = {
    feed_pct: '#0d6efd',        // Blue
    reels_pct: '#198754',       // Green
    organic_pct: '#6c757d'      // Gray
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
      const totalFollows = payload[0]?.payload?.total_follows || 0;
      
      return (
        <div className="bg-white p-3 border rounded shadow-sm">
          <p className="mb-2 fw-bold small">{label}</p>
          <p className="mb-2 small">Total Follows: <strong>{totalFollows.toLocaleString()}</strong></p>
          <div className="pt-2 border-top">
            {payload.map((entry, index) => (
              <p key={index} className="mb-1 small" style={{ color: entry.color }}>
                <span className="fw-semibold">
                  {entry.name.replace('_pct', '').charAt(0).toUpperCase() + 
                   entry.name.replace('_pct', '').slice(1)}:
                </span> {entry.value}%
              </p>
            ))}
          </div>
        </div>
      );
    }
    return null;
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
            {entry.value.replace('_pct', '').charAt(0).toUpperCase() + 
             entry.value.replace('_pct', '').slice(1)}
          </span>
        ))}
      </div>
    );
  };

  // Calculate average percentages
  const calculateAverages = () => {
    if (!data || data.length === 0) return null;

    const totals = data.reduce((acc, period) => {
      acc.feed += parseFloat(period.feed_pct) || 0;
      acc.reels += parseFloat(period.reels_pct) || 0;
      acc.organic += parseFloat(period.organic_pct) || 0;
      acc.count += 1;
      return acc;
    }, { feed: 0, reels: 0, organic: 0, count: 0 });

    return {
      feed: (totals.feed / totals.count).toFixed(1),
      reels: (totals.reels / totals.count).toFixed(1),
      organic: (totals.organic / totals.count).toFixed(1)
    };
  };

  const averages = calculateAverages();

  return (
    <Card className="h-100">
      <Card.Header className="bg-light">
        <h6 className="mb-0 d-flex align-items-center">
          <i className="bi bi-percent me-2"></i>
          Attribution Distribution ({interval.charAt(0).toUpperCase() + interval.slice(1)})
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
              dataKey="date"
              tickFormatter={formatXAxis}
              tick={{ fontSize: 11 }}
              stroke="#666"
            />
            
            <YAxis 
              tick={{ fontSize: 11 }}
              stroke="#666"
              label={{ value: 'Percentage (%)', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
            />
            
            <Tooltip content={<CustomTooltip />} />
            <Legend content={renderLegend} />
            
            {/* Stacked percentage bars */}
            <Bar 
              dataKey="feed_pct" 
              stackId="a"
              fill={attributionColors.feed_pct}
              name="feed_pct"
            />
            <Bar
              dataKey="reels_pct"
              stackId="a"
              fill={attributionColors.reels_pct}
              name="reels_pct"
            />
            <Bar 
              dataKey="organic_pct" 
              stackId="a"
              fill={attributionColors.organic_pct}
              name="organic_pct"
            />
          </BarChart>
        </ResponsiveContainer>
        
        {/* Average percentages summary */}
        {averages && (
          <div className="mt-3 p-2 bg-light rounded">
            <div className="text-center mb-1">
              <small className="text-muted fw-semibold">Average Distribution</small>
            </div>
            <div className="row text-center">
              <div className="col-4">
                <div className="d-flex flex-column">
                  <span
                    style={{
                      width: '100%',
                      height: '4px',
                      backgroundColor: attributionColors.feed_pct,
                      marginBottom: '4px'
                    }}
                  />
                  <small className="text-muted">Feed</small>
                  <strong>{averages.feed}%</strong>
                </div>
              </div>
              <div className="col-4">
                <div className="d-flex flex-column">
                  <span
                    style={{
                      width: '100%',
                      height: '4px',
                      backgroundColor: attributionColors.reels_pct,
                      marginBottom: '4px'
                    }}
                  />
                  <small className="text-muted">Reels</small>
                  <strong>{averages.reels}%</strong>
                </div>
              </div>
              <div className="col-4">
                <div className="d-flex flex-column">
                  <span
                    style={{
                      width: '100%',
                      height: '4px',
                      backgroundColor: attributionColors.organic_pct,
                      marginBottom: '4px'
                    }}
                  />
                  <small className="text-muted">Organic</small>
                  <strong>{averages.organic}%</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </Card.Body>
    </Card>
  );
};

export default AttributionPercentageChart;