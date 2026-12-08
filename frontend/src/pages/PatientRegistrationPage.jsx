import { useEffect, useState } from 'react';
import {
  bookAppointment,
  getAppointments,
  getPatients,
  registerPatient,
} from '../services/api';

export default function PatientRegistrationPage() {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [patientForm, setPatientForm] = useState({
    name: '',
    age: '',
    sex: '1',
    phone: '',
    address: '',
  });

  const [apptForm, setApptForm] = useState({
    patientId: '',
    appointmentDateTime: new Date().toISOString().slice(0, 16),
  });

  async function loadData() {
    try {
      const [patientList, apptList] = await Promise.all([
        getPatients(),
        getAppointments(),
      ]);
      setPatients(patientList);
      setAppointments(apptList);
      if (patientList.length > 0 && !apptForm.patientId) {
        setApptForm((prev) => ({ ...prev, patientId: String(patientList[0].id) }));
      }
    } catch (err) {
      setError('Failed to load patients and appointments.');
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleRegisterPatient(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const created = await registerPatient({
        name: patientForm.name,
        age: Number(patientForm.age),
        sex: Number(patientForm.sex),
        phone: patientForm.phone,
        address: patientForm.address,
      });
      setMessage(`Registered patient "${created.name}" successfully.`);
      setPatientForm({ name: '', age: '', sex: '1', phone: '', address: '' });
      setApptForm((prev) => ({ ...prev, patientId: String(created.id) }));
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not register patient.');
    }
  }

  async function handleBookAppointment(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const booked = await bookAppointment(apptForm);
      setMessage(`Booked appointment for "${booked.patientName}".`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not book appointment.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Patient Registration &amp; Appointment Booking</h1>
          <p className="page-subtitle">
            Register new patients and schedule consultation appointments before clinical triage.
          </p>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2">
        <section className="card">
          <h2 className="card-title">Register New Patient</h2>
          <form onSubmit={handleRegisterPatient}>
            <div className="form-group">
              <label className="form-label" htmlFor="pt-name">Full Name</label>
              <input
                id="pt-name"
                type="text"
                className="form-control"
                value={patientForm.name}
                onChange={(e) => setPatientForm({ ...patientForm, name: e.target.value })}
                placeholder="e.g., Kavita Rao"
                required
              />
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="pt-age">Age (Years)</label>
                <input
                  id="pt-age"
                  type="number"
                  min={1}
                  max={120}
                  className="form-control"
                  value={patientForm.age}
                  onChange={(e) => setPatientForm({ ...patientForm, age: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="pt-sex">Sex</label>
                <select
                  id="pt-sex"
                  className="form-control"
                  value={patientForm.sex}
                  onChange={(e) => setPatientForm({ ...patientForm, sex: e.target.value })}
                >
                  <option value="1">Male (1)</option>
                  <option value="0">Female (0)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="pt-phone">Phone Number</label>
              <input
                id="pt-phone"
                type="tel"
                className="form-control"
                value={patientForm.phone}
                onChange={(e) => setPatientForm({ ...patientForm, phone: e.target.value })}
                placeholder="e.g., 9876543210"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="pt-address">Address</label>
              <input
                id="pt-address"
                type="text"
                className="form-control"
                value={patientForm.address}
                onChange={(e) => setPatientForm({ ...patientForm, address: e.target.value })}
                placeholder="Street, City"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Register Patient
            </button>
          </form>
        </section>

        <section className="card">
          <h2 className="card-title">Book Appointment</h2>
          <form onSubmit={handleBookAppointment}>
            <div className="form-group">
              <label className="form-label" htmlFor="appt-patient">Select Patient</label>
              <select
                id="appt-patient"
                className="form-control"
                value={apptForm.patientId}
                onChange={(e) => setApptForm({ ...apptForm, patientId: e.target.value })}
                required
              >
                <option value="">-- Choose a patient --</option>
                {patients.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.name} (Age {pt.age}, {pt.sex === 1 ? 'Male' : 'Female'})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="appt-dt">Appointment Date &amp; Time</label>
              <input
                id="appt-dt"
                type="datetime-local"
                className="form-control"
                value={apptForm.appointmentDateTime}
                onChange={(e) =>
                  setApptForm({ ...apptForm, appointmentDateTime: e.target.value })
                }
                required
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Book Appointment
            </button>
          </form>

          <h3 style={{ fontSize: '0.98rem', marginTop: 24, marginBottom: 10 }}>
            Active Appointments ({appointments.length})
          </h3>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Date &amp; Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => (
                  <tr key={appt.id}>
                    <td>{appt.patientName}</td>
                    <td>{appt.appointmentDateTime.replace('T', ' ')}</td>
                    <td>
                      <span className="badge badge-medium">{appt.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
