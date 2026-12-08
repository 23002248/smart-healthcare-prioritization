import { useEffect, useState } from 'react';
import { getPatientHistory } from '../services/api';

function getCategoryBadgeClass(category) {
  if (category === 'High') return 'badge badge-high';
  if (category === 'Medium') return 'badge badge-medium';
  return 'badge badge-low';
}

export default function PatientHistoryPage() {
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadHistory() {
      try {
        const data = await getPatientHistory();
        setHistory(data);
      } catch {
        setError('Could not load assessment history.');
      }
    }
    loadHistory();
  }, []);

  const filtered = history.filter((item) =>
    item.patientName.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient &amp; Prediction History</h1>
          <p className="page-subtitle">
            Historical pre-consultation assessments and Estimated Risk Scores (Decision Support Only).
          </p>
        </div>
        <div style={{ minWidth: 240 }}>
          <input
            type="search"
            className="form-control"
            placeholder="Filter by patient name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Assessed At</th>
                <th>Patient</th>
                <th>Age / Sex</th>
                <th>BP / Chol / Max HR</th>
                <th>Estimated Risk Score</th>
                <th>Category</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>No matching records found.</td>
                </tr>
              ) : (
                filtered.map((record) => (
                  <tr key={record.id}>
                    <td>{record.assessedAt}</td>
                    <td><strong>{record.patientName}</strong></td>
                    <td>
                      {record.features?.age} yrs /{' '}
                      {record.features?.sex === 1 ? 'Male' : 'Female'}
                    </td>
                    <td>
                      {record.features?.trestbps} mmHg / {record.features?.chol} mg/dl /{' '}
                      {record.features?.thalach} bpm
                    </td>
                    <td>
                      <strong>{Number(record.estimatedRiskScore).toFixed(2)}</strong>
                    </td>
                    <td>
                      <span className={getCategoryBadgeClass(record.category)}>
                        {record.category}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
