import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Row, Col } from 'react-bootstrap';
import { normalizeDemographicsData, calculatePercentage } from '../utils/demographicsUtils';

/**
 * GenderPieChart Component
 *
 * Displays gender demographics as a donut chart with elegant horizontal legend
 * Includes Male, Female, and Unknown in the chart
 */
const GenderPieChart = ({ genderData, formatNumber, isInfluencer = false }) => {
  // Normalize the data
  const normalized = normalizeDemographicsData(genderData);

  if (!normalized || !normalized.data || normalized.total === 0) {
    return (
      <div className="text-muted text-center py-3">
        <i className="bi bi-info-circle me-2"></i>
        No gender data available
      </div>
    );
  }

  const { data, total } = normalized;

  // Extract gender counts
  const maleCount = parseFloat(data.M) || 0;
  const femaleCount = parseFloat(data.F) || 0;
  const unknownCount = parseFloat(data.U) || 0;

  // Calculate total of only Male + Female (excluding Unknown)
  const maleFemaleTotal = maleCount + femaleCount;

  // Calculate percentages based on Male + Female total only
  const malePercentage = calculatePercentage(maleCount, maleFemaleTotal);
  const femalePercentage = calculatePercentage(femaleCount, maleFemaleTotal);
  // Unknown has no percentage - will show count only

  // Prepare data for donut chart - Only Male and Female
  const chartData = [
    {
      name: 'Male',
      label: 'Erkek',
      value: maleCount,
      percentage: malePercentage
    },
    {
      name: 'Female',
      label: 'Kadın',
      value: femaleCount,
      percentage: femalePercentage
    }
  ].filter(item => item.value > 0); // Only include if value > 0

  // Legend data - Include all three for the legend
  const legendData = [
    {
      name: 'Male',
      label: 'Erkek',
      value: maleCount,
      percentage: malePercentage,
      showInChart: true,
      showPercentage: true
    },
    {
      name: 'Female',
      label: 'Kadın',
      value: femaleCount,
      percentage: femalePercentage,
      showInChart: true,
      showPercentage: true
    },
    {
      name: 'Unknown',
      label: 'Bilinmeyen',
      value: unknownCount,
      percentage: null,  // No percentage for Unknown
      showInChart: false,
      showPercentage: false  // Don't show percentage for Unknown
    }
  ]
  .filter(item => item.value > 0)           // Only include if value > 0
  .filter(item => !isInfluencer || item.name !== 'Unknown'); // Hide Unknown for influencers

  // Purple color scheme
  const COLORS = {
    Male: '#E6DFFF',      // Light purple/lavender for males
    Female: '#3D2589',    // Dark purple for females
    Unknown: '#A69BC9'    // Medium purple for unknown
  };

  // Custom tooltip
  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div style={{
          backgroundColor: 'white',
          padding: '8px 12px',
          border: '1px solid #ddd',
          borderRadius: '4px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          fontSize: '13px'
        }}>
          <p className="mb-1" style={{ fontWeight: '600', color: '#333' }}>
            {data.label}
          </p>
          <p className="mb-0" style={{ color: '#666' }}>
            {formatNumber(data.value)} ({data.percentage.toFixed(1)}%)
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <Row className="align-items-center">
      {/* Donut Chart - Left Side */}
      <Col md={6} className="d-flex justify-content-center">
        <ResponsiveContainer width="100%" height={240}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={90}
              fill="#8884d8"
              paddingAngle={2}
              dataKey="value"
              labelLine={false}
              label={false}
            >
              {chartData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[entry.name]}
                  stroke="none"
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </Col>

      {/* Legend - Right Side */}
      <Col md={6}>
        <div className="gender-donut-legend">
          {legendData.map((item, index) => (
            <div
              key={index}
              className="legend-item d-flex align-items-center mb-3"
              style={{ fontSize: '16px' }}
            >
              {/* Color Indicator Dot - only for items shown in chart */}
              {item.showInChart ? (
                <div
                  style={{
                    width: '12px',
                    height: '12px',
                    backgroundColor: COLORS[item.name],
                    borderRadius: '50%',
                    marginRight: '12px',
                    flexShrink: 0
                  }}
                ></div>
              ) : (
                <i className="bi bi-question-circle" style={{
                  fontSize: '12px',
                  color: '#A69BC9',
                  marginRight: '12px'
                }}></i>
              )}

              {/* Percentage - Only show for Male/Female */}
              {item.showPercentage && (
                <>
                  <span style={{
                    fontWeight: '600',
                    color: '#333',
                    minWidth: '50px'
                  }}>
                    %{Math.round(item.percentage)}
                  </span>

                  {/* Vertical Separator */}
                  <span style={{
                    margin: '0 12px',
                    color: '#ddd',
                    fontSize: '18px'
                  }}>
                    |
                  </span>
                </>
              )}

              {/* Label */}
              <span style={{
                color: '#333',
                fontWeight: '400',
                marginLeft: item.showPercentage ? '0' : '0'
              }}>
                {item.label}
              </span>

              {/* Count (optional - subtle) */}
              <span style={{
                marginLeft: 'auto',
                color: '#999',
                fontSize: '13px'
              }}>
                {formatNumber(item.value)}
              </span>
            </div>
          ))}

          {/* Total */}
          <div className="mt-4 pt-3" style={{ borderTop: '1px solid #eee' }}>
            <div className="d-flex justify-content-between align-items-center">
              <span style={{ fontWeight: '600', color: '#333' }}>
                Toplam
              </span>
              <span style={{ fontWeight: '600', color: '#666' }}>
                {formatNumber(total)}
              </span>
            </div>
          </div>
        </div>
      </Col>
    </Row>
  );
};

export default GenderPieChart;
