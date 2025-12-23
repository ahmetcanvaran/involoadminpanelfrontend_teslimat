import React, { useMemo } from 'react';
import {
  AreaChart,
  Area,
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

const FollowerAttributionChart = ({
  data,
  interval = 'daily',
  height = 400,
  showGrid = true
}) => {
  // Extend data to today's date
  const dateKey = interval === 'daily' ? 'date' : 'period';
  const extendedData = useMemo(() => {
    return extendDataToToday(data, dateKey, interval);
  }, [data, dateKey, interval]);

  // Attribution colors
  const attributionColors = {
    feed: '#0d6efd',        // Blue
    reels: '#198754',       // Green
    organic: '#6c757d40',   // Gray with transparency
    net_change: '#212529'   // Dark gray for line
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

  // Custom tooltip with detailed attribution info
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const totalMediaFollows = (data.feed_follows || 0) +
                               (data.reels_follows || 0);
      const attributionRate = data.new_follows > 0 ?
        ((totalMediaFollows / data.new_follows) * 100).toFixed(1) : 0;

      return (
        <div className="bg-white p-3 border rounded shadow-sm" style={{ minWidth: '250px' }}>
          <p className="mb-2 fw-bold small">{label}</p>
          
          <div className="mb-2">
            <p className="mb-1 small fw-semibold">Follower Changes:</p>
            <div className="ps-2">
              <p className="mb-0 small text-success">
                <i className="bi bi-arrow-up-circle me-1"></i>
                New Follows: {data.new_follows?.toLocaleString() || 0}
              </p>
              <p className="mb-0 small text-danger">
                <i className="bi bi-arrow-down-circle me-1"></i>
                Unfollows: {data.unfollows?.toLocaleString() || 0}
              </p>
              <p className="mb-0 small fw-bold">
                Net Change: <span className={data.net_change >= 0 ? 'text-success' : 'text-danger'}>
                  {data.net_change >= 0 ? '+' : ''}{data.net_change?.toLocaleString() || 0}
                </span>
              </p>
            </div>
          </div>

          <div className="mb-2">
            <p className="mb-1 small fw-semibold">Attribution Breakdown:</p>
            <div className="ps-2">
              {data.feed_follows > 0 && (
                <p className="mb-0 small">
                  <span style={{ color: attributionColors.feed }}>●</span> Feed: {data.feed_follows.toLocaleString()}
                </p>
              )}
              {data.reels_follows > 0 && (
                <p className="mb-0 small">
                  <span style={{ color: attributionColors.reels }}>●</span> Reels: {data.reels_follows.toLocaleString()}
                </p>
              )}
              {data.organic_follows > 0 && (
                <p className="mb-0 small">
                  <span style={{ color: '#6c757d' }}>●</span> Organic: {data.organic_follows.toLocaleString()}
                </p>
              )}
            </div>
          </div>

          <div className="pt-2 border-top">
            <p className="mb-0 small">
              <strong>Media Attribution:</strong> {attributionRate}%
            </p>
            {data.post_count !== undefined && (
              <p className="mb-0 small">
                <strong>Posts Published:</strong> {data.post_count}
              </p>
            )}
          </div>
        </div>
      );
    }
    return null;
  };

  // Format Y-axis values
  const formatYAxis = (value) => {
    if (Math.abs(value) >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return value;
  };

  // Custom legend
  const renderLegend = (props) => {
    const { payload } = props;
    return (
      <div className="d-flex flex-wrap justify-content-center mt-2">
        {payload
          .filter(entry => entry.value !== 'net_change')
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
              {entry.value.replace('_follows', '').charAt(0).toUpperCase() + 
               entry.value.replace('_follows', '').slice(1)}
            </span>
          ))}
        <span className="mx-2 small">
          <span 
            style={{ 
              display: 'inline-block',
              width: '12px',
              height: '2px',
              backgroundColor: attributionColors.net_change,
              marginRight: '5px',
              marginBottom: '3px'
            }}
          />
          Net Change
        </span>
      </div>
    );
  };

  // Calculate summary stats
  const calculateStats = () => {
    if (!data || data.length === 0) return null;

    const totals = data.reduce((acc, period) => {
      acc.media_follows += (period.feed_follows || 0) +
                          (period.reels_follows || 0);
      acc.organic_follows += period.organic_follows || 0;
      acc.total_follows += period.new_follows || 0;
      return acc;
    }, { media_follows: 0, organic_follows: 0, total_follows: 0 });

    const attributionRate = totals.total_follows > 0 ?
      ((totals.media_follows / totals.total_follows) * 100).toFixed(1) : 0;

    return {
      ...totals,
      attributionRate
    };
  };

  const stats = calculateStats();

  return (
    <Card className="h-100">
      <Card.Header className="bg-light d-flex justify-content-between align-items-center">
        <h6 className="mb-0 d-flex align-items-center">
          <i className="bi bi-people-fill me-2"></i>
          Follower Growth Attribution ({interval.charAt(0).toUpperCase() + interval.slice(1)})
        </h6>
        {stats && (
          <div className="d-flex align-items-center">
            <small className="text-muted me-3">
              Media Attribution: <strong className="text-primary">{stats.attributionRate}%</strong>
            </small>
            <small className="text-muted">
              Total Follows: <strong>{stats.total_follows.toLocaleString()}</strong>
            </small>
          </div>
        )}
      </Card.Header>
      <Card.Body>
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart
            data={extendedData}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="feedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={attributionColors.feed} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={attributionColors.feed} stopOpacity={0.4}/>
              </linearGradient>
              <linearGradient id="reelsGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={attributionColors.reels} stopOpacity={0.8}/>
                <stop offset="95%" stopColor={attributionColors.reels} stopOpacity={0.4}/>
              </linearGradient>
              <linearGradient id="organicGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6c757d" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#6c757d" stopOpacity={0.1}/>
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
              label={{ value: 'Followers', angle: -90, position: 'insideLeft', style: { fontSize: 11 } }}
            />
            
            <Tooltip content={<CustomTooltip />} />
            <Legend content={renderLegend} />
            
            {/* Reference line at zero */}
            <ReferenceLine y={0} stroke="#666" strokeDasharray="3 3" opacity={0.5} />
            
            {/* Stacked areas for attribution */}
            <Area
              type="monotone"
              dataKey="feed_follows"
              stackId="1"
              stroke={attributionColors.feed}
              fill="url(#feedGradient)"
              name="feed_follows"
            />
            <Area
              type="monotone"
              dataKey="reels_follows"
              stackId="1"
              stroke={attributionColors.reels}
              fill="url(#reelsGradient)"
              name="reels_follows"
            />
            <Area
              type="monotone"
              dataKey="organic_follows"
              stackId="1"
              stroke="#6c757d"
              fill="url(#organicGradient)"
              name="organic_follows"
            />
            
            {/* Net change line */}
            <Line
              type="monotone"
              dataKey="net_change"
              stroke={attributionColors.net_change}
              strokeWidth={2}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
              name="net_change"
            />
          </AreaChart>
        </ResponsiveContainer>
        
        {/* Attribution insights */}
        <div className="mt-3 p-2 bg-light rounded">
          <div className="row text-center">
            <div className="col-4">
              <small className="text-muted d-block">Feed Impact</small>
              <strong style={{ color: attributionColors.feed }}>
                {data?.reduce((sum, d) => sum + (d.feed_follows || 0), 0).toLocaleString()}
              </strong>
            </div>
            <div className="col-4">
              <small className="text-muted d-block">Reels Impact</small>
              <strong style={{ color: attributionColors.reels }}>
                {data?.reduce((sum, d) => sum + (d.reels_follows || 0), 0).toLocaleString()}
              </strong>
            </div>
            <div className="col-4">
              <small className="text-muted d-block">Organic Growth</small>
              <strong style={{ color: '#6c757d' }}>
                {data?.reduce((sum, d) => sum + (d.organic_follows || 0), 0).toLocaleString()}
              </strong>
            </div>
          </div>
        </div>
      </Card.Body>
    </Card>
  );
};

export default FollowerAttributionChart;