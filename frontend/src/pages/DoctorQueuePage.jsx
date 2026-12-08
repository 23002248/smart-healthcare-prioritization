import { useCallback, useEffect, useState } from 'react';
import { getWaitingQueue } from '../services/api';

const REFRESH_INTERVAL_SECONDS = 30;

function getCategoryBadgeClass(category) {
  if (category === 'High') return 'badge badge-high';
  if (category === 'Medium') return 'badge badge-medium';
  return 'badge badge-low';
}

export default function DoctorQueuePage() {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(REFRESH_INTERVAL_SECONDS);

  const loadQueue = useCallback(async () => {
    try {
      setError('');
      const data = await getWaitingQueue();
      setQueue(data);
      setLastUpdated(new Date().toLocaleTimeString());
      setSecondsLeft(REFRESH_INTERVAL_SECONDS);
    } catch {
      setError('Failed to fetch waiting queue.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
    const pollTimer = setInterval(() => {
      loadQueue();
    }, REFRESH_INTERVAL_SECONDS * 1000);

    const countdownTimer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 1 ? prev - 1 : REFRESH_INTERVAL_SECONDS));
    }, 1000);

    return () => {
      clearInterval(pollTimer);
      clearInterval(countdownTimer);
    };
  }, [loadQueue]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Doctor Dynamic Waiting Queue</h1>
          <p className="page-subtitle">
            Prioritized by Estimated Risk Score and waiting time (Emergency override for risk &gt; 0.90).
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="form-hint">
            Auto-refresh in {secondsLeft}s {lastUpdated ? `(Last: ${lastUpdated})` : ''}
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadQueue}>
            Refresh Now
          </button>
        </div>
      </div>

      <div className="disclaimer-box" style={{ marginBottom: 16 }}>
        <strong>Decision Support Only:</strong> Queue priority uses the Estimated Risk Score
        combined with waiting duration (Priority = 0.7 &times; Risk + 0.3 &times; min(Wait/120, 1))
        and is not a medical diagnosis.
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        {loading ? (
          <p>Loading waiting queue...</p>
        ) : queue.length === 0 ? (
          <p>No patients are currently waiting.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Queue #</th>
                  <th>Patient Name</th>
                  <th>Estimated Risk Score</th>
                  <th>Risk Category</th>
                  <th>Waiting Minutes</th>
                  <th>Priority Score</th>
                  <th>Alert</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((item, idx) => (
                  <tr key={item.appointmentId} className={item.emergency ? 'emergency-row' : ''}>
                    <td><strong>#{idx + 1}</strong></td>
                    <td>{item.patientName}</td>
                    <td>{Number(item.estimatedRiskScore).toFixed(2)}</td>
                    <td>
                      <span className={getCategoryBadgeClass(item.riskCategory)}>
                        {item.riskCategory}
                      </span>
                    </td>
                    <td>{item.waitingMinutes} min</td>
                    <td><strong>{Number(item.priorityScore).toFixed(4)}</strong></td>
                    <td>
                      {item.emergency ? (
                        <span className="badge badge-emergency">EMERGENCY (&gt; 0.9)</span>
                      ) : (
                        <span className="form-hint">Standard</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
