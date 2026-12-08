import { useEffect, useState } from 'react';
import { getPatients, submitAssessment } from '../services/api';

const INITIAL_FEATURES = {
  age: 55,
  sex: 1,
  cp: 2,
  trestbps: 130,
  chol: 220,
  fbs: 0,
  restecg: 0,
  thalach: 150,
  exang: 0,
  oldpeak: 1.0,
  slope: 2,
  ca: 0,
  thal: 3,
};

const HIGH_RISK_SAMPLE = {
  age: 63,
  sex: 1,
  cp: 4,
  trestbps: 145,
  chol: 233,
  fbs: 1,
  restecg: 2,
  thalach: 120,
  exang: 1,
  oldpeak: 2.3,
  slope: 3,
  ca: 2,
  thal: 7,
};

const LOW_RISK_SAMPLE = {
  age: 41,
  sex: 0,
  cp: 2,
  trestbps: 118,
  chol: 195,
  fbs: 0,
  restecg: 0,
  thalach: 175,
  exang: 0,
  oldpeak: 0.0,
  slope: 1,
  ca: 0,
  thal: 3,
};

function getCategoryBadgeClass(category) {
  if (category === 'High') return 'badge badge-high';
  if (category === 'Medium') return 'badge badge-medium';
  return 'badge badge-low';
}

export default function NurseAssessmentPage() {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [newSymptoms, setNewSymptoms] = useState(false);
  const [features, setFeatures] = useState(INITIAL_FEATURES);
  const [prediction, setPrediction] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchPatients() {
      try {
        const list = await getPatients();
        setPatients(list);
        if (list.length > 0) {
          setSelectedPatientId(String(list[0].id));
          setFeatures((prev) => ({
            ...prev,
            age: list[0].age,
            sex: list[0].sex,
          }));
        }
      } catch {
        setError('Unable to load registered patients.');
      }
    }
    fetchPatients();
  }, []);

  function handlePatientChange(e) {
    const id = e.target.value;
    setSelectedPatientId(id);
    const match = patients.find((p) => String(p.id) === id);
    if (match) {
      setFeatures((prev) => ({
        ...prev,
        age: match.age,
        sex: match.sex,
      }));
    }
  }

  function handleFieldChange(name, rawValue, isFloat = false) {
    const parsed = rawValue === '' ? '' : isFloat ? parseFloat(rawValue) : parseInt(rawValue, 10);
    setFeatures((prev) => ({ ...prev, [name]: parsed }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setPrediction(null);
    setSubmitting(true);

    try {
      const payload = {
        age: Number(features.age),
        sex: Number(features.sex),
        cp: Number(features.cp),
        trestbps: Number(features.trestbps),
        chol: Number(features.chol),
        fbs: Number(features.fbs),
        restecg: Number(features.restecg),
        thalach: Number(features.thalach),
        exang: Number(features.exang),
        oldpeak: Number(features.oldpeak),
        slope: Number(features.slope),
        ca: Number(features.ca),
        thal: Number(features.thal),
      };
      const result = await submitAssessment(selectedPatientId, payload, newSymptoms);
      setPrediction(result);
    } catch (err) {
      setError(
        err.response?.data?.detail?.[0]?.msg ||
          err.response?.data?.message ||
          'Failed to reach the ML prediction service at http://localhost:8000/predict. Make sure uvicorn is running.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Nurse Pre-Consultation Assessment</h1>
          <p className="page-subtitle">
            Enter strictly the 13 UCI Cleveland clinical features to generate an Estimated Risk Score.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setFeatures(HIGH_RISK_SAMPLE)}
          >
            Load High-Risk Sample
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setFeatures(LOW_RISK_SAMPLE)}
          >
            Load Low-Risk Sample
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="card" onSubmit={handleSubmit}>
        <div className="grid-2" style={{ marginBottom: 8 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="assess-patient">Patient</label>
            <select
              id="assess-patient"
              className="form-control"
              value={selectedPatientId}
              onChange={handlePatientChange}
              required
            >
              <option value="">-- Select patient --</option>
              {patients.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.name} (Age {pt.age})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ justifyContent: 'center' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 18 }}>
              <input
                type="checkbox"
                checked={newSymptoms}
                onChange={(e) => setNewSymptoms(e.target.checked)}
              />
              New or worsened symptoms reported since last visit
            </label>
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '10px 0 18px' }} />

        <div className="grid-3">
          <div className="form-group">
            <label className="form-label" htmlFor="age">1. Age (age)</label>
            <input
              id="age"
              type="number"
              min={1}
              max={120}
              className="form-control"
              value={features.age}
              onChange={(e) => handleFieldChange('age', e.target.value)}
              required
            />
            <span className="form-hint">Years (1–120)</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="sex">2. Biological Sex (sex)</label>
            <select
              id="sex"
              className="form-control"
              value={features.sex}
              onChange={(e) => handleFieldChange('sex', e.target.value)}
            >
              <option value={1}>1 — Male</option>
              <option value={0}>0 — Female</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cp">3. Chest Pain Type (cp)</label>
            <select
              id="cp"
              className="form-control"
              value={features.cp}
              onChange={(e) => handleFieldChange('cp', e.target.value)}
            >
              <option value={1}>1 — Typical Angina</option>
              <option value={2}>2 — Atypical Angina</option>
              <option value={3}>3 — Non-Anginal Pain</option>
              <option value={4}>4 — Asymptomatic</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="trestbps">4. Resting BP (trestbps)</label>
            <input
              id="trestbps"
              type="number"
              min={50}
              max={300}
              className="form-control"
              value={features.trestbps}
              onChange={(e) => handleFieldChange('trestbps', e.target.value)}
              required
            />
            <span className="form-hint">mm Hg on admission (50–300)</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="chol">5. Serum Cholesterol (chol)</label>
            <input
              id="chol"
              type="number"
              min={50}
              max={700}
              className="form-control"
              value={features.chol}
              onChange={(e) => handleFieldChange('chol', e.target.value)}
              required
            />
            <span className="form-hint">mg/dl (50–700)</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fbs">6. Fasting Blood Sugar &gt; 120 mg/dl (fbs)</label>
            <select
              id="fbs"
              className="form-control"
              value={features.fbs}
              onChange={(e) => handleFieldChange('fbs', e.target.value)}
            >
              <option value={0}>0 — False (&le; 120 mg/dl)</option>
              <option value={1}>1 — True (&gt; 120 mg/dl)</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="restecg">7. Resting ECG Results (restecg)</label>
            <select
              id="restecg"
              className="form-control"
              value={features.restecg}
              onChange={(e) => handleFieldChange('restecg', e.target.value)}
            >
              <option value={0}>0 — Normal</option>
              <option value={1}>1 — ST-T Wave Abnormality</option>
              <option value={2}>2 — Left Ventricular Hypertrophy</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="thalach">8. Max Heart Rate Achieved (thalach)</label>
            <input
              id="thalach"
              type="number"
              min={40}
              max={250}
              className="form-control"
              value={features.thalach}
              onChange={(e) => handleFieldChange('thalach', e.target.value)}
              required
            />
            <span className="form-hint">Beats per minute (40–250)</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="exang">9. Exercise Induced Angina (exang)</label>
            <select
              id="exang"
              className="form-control"
              value={features.exang}
              onChange={(e) => handleFieldChange('exang', e.target.value)}
            >
              <option value={0}>0 — No</option>
              <option value={1}>1 — Yes</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="oldpeak">10. ST Depression (oldpeak)</label>
            <input
              id="oldpeak"
              type="number"
              step="0.1"
              min={0}
              max={10}
              className="form-control"
              value={features.oldpeak}
              onChange={(e) => handleFieldChange('oldpeak', e.target.value, true)}
              required
            />
            <span className="form-hint">Exercise relative to rest (0.0–10.0)</span>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="slope">11. Peak Exercise ST Slope (slope)</label>
            <select
              id="slope"
              className="form-control"
              value={features.slope}
              onChange={(e) => handleFieldChange('slope', e.target.value)}
            >
              <option value={1}>1 — Upsloping</option>
              <option value={2}>2 — Flat</option>
              <option value={3}>3 — Downsloping</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="ca">12. Major Vessels Colored (ca)</label>
            <select
              id="ca"
              className="form-control"
              value={features.ca}
              onChange={(e) => handleFieldChange('ca', e.target.value)}
            >
              <option value={0}>0 — 0 Vessels</option>
              <option value={1}>1 — 1 Vessel</option>
              <option value={2}>2 — 2 Vessels</option>
              <option value={3}>3 — 3 Vessels</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="thal">13. Thalassemia (thal)</label>
            <select
              id="thal"
              className="form-control"
              value={features.thal}
              onChange={(e) => handleFieldChange('thal', e.target.value)}
            >
              <option value={3}>3 — Normal</option>
              <option value={6}>6 — Fixed Defect</option>
              <option value={7}>7 — Reversible Defect</option>
            </select>
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Calculating Estimated Risk Score...' : 'Submit Assessment & Predict Risk'}
        </button>

        {prediction && (
          <div className="risk-result-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div className="form-hint" style={{ fontWeight: 700, textTransform: 'uppercase' }}>
                  {prediction.label || 'Estimated Risk Score'} — {prediction.patientName}
                </div>
                <div className="risk-score-big">
                  {Number(prediction.estimated_risk_score).toFixed(2)} (
                  {(Number(prediction.estimated_risk_score) * 100).toFixed(1)}%)
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span className={getCategoryBadgeClass(prediction.category)}>
                  {prediction.category} Risk
                </span>
                {Number(prediction.estimated_risk_score) > 0.9 && (
                  <span className="badge badge-emergency">EMERGENCY PRIORITY</span>
                )}
              </div>
            </div>

            <div className="disclaimer-box">
              <strong>Decision Support Only:</strong>{' '}
              {prediction.disclaimer ||
                'This Estimated Risk Score is for clinical prioritization support only and is NOT a medical diagnosis.'}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
