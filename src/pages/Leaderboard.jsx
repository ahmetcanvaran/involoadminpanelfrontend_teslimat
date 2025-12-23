import React, { useState, useEffect } from 'react';
import { Container, Card, Table, Spinner, Alert, Badge } from 'react-bootstrap';
import Navigation from '../components/Navigation';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const Leaderboard = () => {
  const { user } = useAuth();
  const [leaderboard, setLeaderboard] = useState([]);
  const [userPosition, setUserPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get('/performance/leaderboard?limit=50');
      const data = response.data.data;
      
      if (data.leaderboard) {
        setLeaderboard(data.leaderboard);
      }
      
      if (data.user_position) {
        setUserPosition(data.user_position);
      }
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
      setError('Failed to load leaderboard data');
    } finally {
      setLoading(false);
    }
  };

  const getPositionClass = (position) => {
    if (position === 1) return 'gold';
    if (position === 2) return 'silver';
    if (position === 3) return 'bronze';
    return '';
  };

  const getPositionIcon = (position) => {
    if (position === 1) return '🥇';
    if (position === 2) return '🥈';
    if (position === 3) return '🥉';
    return position;
  };

  const formatAccuracy = (accuracy) => {
    return accuracy ? `${(accuracy * 100).toFixed(1)}%` : 'N/A';
  };

  if (loading) {
    return (
      <>
        <Navigation />
        <Container className="loading-container">
          <Spinner animation="border" />
        </Container>
      </>
    );
  }

  return (
    <>
      <Navigation />
      <Container>
        <h1 className="mb-4">
          <i className="bi bi-trophy-fill text-warning me-2"></i>
          Labeler Leaderboard
        </h1>

        {error && <Alert variant="danger">{error}</Alert>}

        <Card>
          <Card.Header>
            <h5 className="mb-0">Top Performers</h5>
          </Card.Header>
          <Card.Body className="p-0">
            <div className="table-responsive">
              <Table responsive striped hover className="mb-0">
                <thead>
                  <tr>
                    <th width="80">Rank</th>
                    <th>Username</th>
                    <th>Total Submissions</th>
                    <th>Approved</th>
                    <th>Accuracy Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.map((labeler) => (
                    <tr 
                      key={labeler.user_id}
                      className={labeler.user_id === user?.user_id ? 'table-primary' : ''}
                    >
                      <td>
                        <span className={`leaderboard-position ${getPositionClass(labeler.position)}`}>
                          {getPositionIcon(labeler.position)}
                        </span>
                      </td>
                      <td>
                        {labeler.username}
                        {labeler.user_id === user?.user_id && (
                          <Badge bg="primary" className="ms-2">You</Badge>
                        )}
                      </td>
                      <td>{labeler.total_submissions}</td>
                      <td className="text-success">{labeler.approved_submissions}</td>
                      <td>
                        <Badge bg={labeler.accuracy_rate >= 0.8 ? 'success' : 'warning'}>
                          {formatAccuracy(labeler.accuracy_rate)}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
              
              {leaderboard.length === 0 && (
                <div className="text-center py-3">
                  <p className="text-muted mb-0">No leaderboard data available</p>
                </div>
              )}
            </div>
          </Card.Body>
        </Card>

        {/* User's position if not in top list */}
        {userPosition && userPosition.position > leaderboard.length && (
          <Card className="mt-3">
            <Card.Header>
              <h5 className="mb-0">Your Position</h5>
            </Card.Header>
            <Card.Body>
              <Table responsive hover>
                <tbody>
                  <tr className="table-primary">
                    <td width="80">
                      <span className="leaderboard-position">
                        {userPosition.position}
                      </span>
                    </td>
                    <td>
                      {userPosition.username}
                      <Badge bg="primary" className="ms-2">You</Badge>
                    </td>
                    <td>{userPosition.total_submissions}</td>
                    <td className="text-success">{userPosition.approved_submissions}</td>
                    <td>
                      <Badge bg={userPosition.accuracy_rate >= 0.8 ? 'success' : 'warning'}>
                        {formatAccuracy(userPosition.accuracy_rate)}
                      </Badge>
                    </td>
                  </tr>
                </tbody>
              </Table>
            </Card.Body>
          </Card>
        )}

        <Card className="mt-3">
          <Card.Body>
            <h6>How is the leaderboard calculated?</h6>
            <p className="mb-0 text-muted">
              Rankings are based on a combination of accuracy rate and total approved submissions. 
              Labelers with higher accuracy and more approved submissions rank higher.
            </p>
          </Card.Body>
        </Card>
      </Container>
    </>
  );
};

export default Leaderboard;