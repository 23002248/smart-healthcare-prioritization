import axios from 'axios';
import { getAuth } from '../utils/auth';

/**
 * Toggle between mock backend data (Phase 2) and live Spring Boot backend (Phase 3).
 * Note: Nurse pre-consultation assessment ALWAYS calls the live Phase 1 FastAPI
 * endpoint (http://localhost:8000/predict) even when USE_MOCK is true.
 */
export const USE_MOCK = true;

const BACKEND_BASE_URL = 'http://localhost:8080';
const ML_BASE_URL = 'http://localhost:8000';

const apiClient = axios.create({
  baseURL: BACKEND_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const auth = getAuth();
  if (auth?.token) {
    config.headers.Authorization = `Bearer ${auth.token}`;
  }
  return config;
});

const mlClient = axios.create({
  baseURL: ML_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// ---------------------------------------------------------------------------
// Mock Data Store (used only when USE_MOCK === true)
// ---------------------------------------------------------------------------
const MOCK_USERS = [
  { id: 1, username: 'admin', fullName: 'System Administrator', role: 'ADMIN', active: true },
  { id: 2, username: 'doctor', fullName: 'Dr. Ananya Sharma', role: 'DOCTOR', active: true },
  { id: 3, username: 'nurse', fullName: 'Nurse Priya Nair', role: 'NURSE', active: true },
];

const MOCK_PASSWORDS = {
  admin: 'admin123',
  doctor: 'doctor123',
  nurse: 'nurse123',
};

let mockPatients = [
  {
    id: 101,
    name: 'Ramesh Verma',
    age: 64,
    sex: 1,
    phone: '9876543210',
    address: '14 MG Road, Bengaluru',
  },
  {
    id: 102,
    name: 'Meena Iyer',
    age: 52,
    sex: 0,
    phone: '9822113344',
    address: '22 Anna Nagar, Chennai',
  },
  {
    id: 103,
    name: 'Arjun Kulkarni',
    age: 41,
    sex: 1,
    phone: '9811002299',
    address: '8 FC Road, Pune',
  },
  {
    id: 104,
    name: 'Suresh Menon',
    age: 68,
    sex: 1,
    phone: '9845098450',
    address: '51 Marine Drive, Kochi',
  },
];

let mockAppointments = [
  {
    id: 201,
    patientId: 101,
    patientName: 'Ramesh Verma',
    appointmentDateTime: '2026-12-08T09:00',
    status: 'WAITING',
    waitingMinutes: 35,
  },
  {
    id: 202,
    patientId: 102,
    patientName: 'Meena Iyer',
    appointmentDateTime: '2026-12-08T09:15',
    status: 'WAITING',
    waitingMinutes: 85,
  },
  {
    id: 203,
    patientId: 103,
    patientName: 'Arjun Kulkarni',
    appointmentDateTime: '2026-12-08T09:30',
    status: 'WAITING',
    waitingMinutes: 40,
  },
  {
    id: 204,
    patientId: 104,
    patientName: 'Suresh Menon',
    appointmentDateTime: '2026-12-08T09:45',
    status: 'WAITING',
    waitingMinutes: 12,
  },
];

let mockAssessments = [
  {
    id: 301,
    patientId: 101,
    patientName: 'Ramesh Verma',
    assessedAt: '2026-12-08 08:30',
    estimatedRiskScore: 0.94,
    category: 'High',
    features: {
      age: 64, sex: 1, cp: 4, trestbps: 152, chol: 268, fbs: 1,
      restecg: 2, thalach: 118, exang: 1, oldpeak: 2.6, slope: 3, ca: 2, thal: 7,
    },
  },
  {
    id: 302,
    patientId: 102,
    patientName: 'Meena Iyer',
    assessedAt: '2026-12-08 08:20',
    estimatedRiskScore: 0.56,
    category: 'Medium',
    features: {
      age: 52, sex: 0, cp: 3, trestbps: 138, chol: 240, fbs: 0,
      restecg: 1, thalach: 148, exang: 0, oldpeak: 1.2, slope: 2, ca: 1, thal: 3,
    },
  },
  {
    id: 303,
    patientId: 103,
    patientName: 'Arjun Kulkarni',
    assessedAt: '2026-12-08 08:15',
    estimatedRiskScore: 0.14,
    category: 'Low',
    features: {
      age: 41, sex: 1, cp: 2, trestbps: 118, chol: 196, fbs: 0,
      restecg: 0, thalach: 174, exang: 0, oldpeak: 0.0, slope: 1, ca: 0, thal: 3,
    },
  },
  {
    id: 304,
    patientId: 104,
    patientName: 'Suresh Menon',
    assessedAt: '2026-12-08 08:35',
    estimatedRiskScore: 0.82,
    category: 'High',
    features: {
      age: 68, sex: 1, cp: 4, trestbps: 148, chol: 254, fbs: 0,
      restecg: 2, thalach: 126, exang: 1, oldpeak: 2.0, slope: 2, ca: 2, thal: 7,
    },
  },
];

let mockUsersState = [...MOCK_USERS];

function computeDynamicPriority(risk, waitingMinutes, w1 = 0.7, w2 = 0.3, wMax = 120) {
  const normalizedWait = Math.min(waitingMinutes / wMax, 1);
  return Number((w1 * risk + w2 * normalizedWait).toFixed(4));
}

function buildMockQueue() {
  const waitingAppointments = mockAppointments.filter((a) => a.status === 'WAITING');

  const items = waitingAppointments.map((appt) => {
    const latestAssessment = [...mockAssessments]
      .reverse()
      .find((item) => item.patientId === appt.patientId);

    const risk = latestAssessment ? latestAssessment.estimatedRiskScore : 0.25;
    const category = latestAssessment ? latestAssessment.category : 'Low';
    const emergency = risk > 0.9;
    const priorityScore = computeDynamicPriority(risk, appt.waitingMinutes);

    return {
      appointmentId: appt.id,
      patientId: appt.patientId,
      patientName: appt.patientName,
      estimatedRiskScore: risk,
      riskCategory: category,
      waitingMinutes: appt.waitingMinutes,
      priorityScore,
      emergency,
    };
  });

  // Emergency override (risk > 0.9) placed at the top, then descending by priorityScore
  items.sort((a, b) => {
    if (a.emergency !== b.emergency) {
      return a.emergency ? -1 : 1;
    }
    return b.priorityScore - a.priorityScore;
  });

  return items;
}

// ---------------------------------------------------------------------------
// Public API Functions
// ---------------------------------------------------------------------------

export async function loginUser(username, password) {
  if (USE_MOCK) {
    const cleanUser = username.trim().toLowerCase();
    const matched = mockUsersState.find((u) => u.username.toLowerCase() === cleanUser);
    if (!matched || !matched.active || MOCK_PASSWORDS[cleanUser] !== password) {
      throw new Error('Invalid username or password. Try nurse/nurse123, doctor/doctor123, or admin/admin123.');
    }
    return {
      token: `mock-jwt-token-${matched.role.toLowerCase()}-${Date.now()}`,
      username: matched.username,
      fullName: matched.fullName,
      role: matched.role,
    };
  }
  const response = await apiClient.post('/auth/login', { username, password });
  return response.data;
}

export async function getPatients() {
  if (USE_MOCK) {
    return [...mockPatients];
  }
  const response = await apiClient.get('/patients');
  return response.data;
}

export async function registerPatient(patientData) {
  if (USE_MOCK) {
    const newPatient = {
      id: Date.now(),
      name: patientData.name.trim(),
      age: Number(patientData.age),
      sex: Number(patientData.sex),
      phone: patientData.phone.trim(),
      address: patientData.address.trim(),
    };
    mockPatients = [newPatient, ...mockPatients];
    return newPatient;
  }
  const response = await apiClient.post('/patients', patientData);
  return response.data;
}

export async function getAppointments() {
  if (USE_MOCK) {
    return [...mockAppointments];
  }
  const response = await apiClient.get('/appointments');
  return response.data;
}

export async function bookAppointment(appointmentData) {
  if (USE_MOCK) {
    const patient = mockPatients.find((p) => p.id === Number(appointmentData.patientId));
    const newAppt = {
      id: Date.now(),
      patientId: Number(appointmentData.patientId),
      patientName: patient ? patient.name : 'Unknown Patient',
      appointmentDateTime: appointmentData.appointmentDateTime,
      status: 'WAITING',
      waitingMinutes: 5,
    };
    mockAppointments = [newAppt, ...mockAppointments];
    return newAppt;
  }
  const response = await apiClient.post('/appointments', appointmentData);
  return response.data;
}

/**
 * Calls the LIVE Phase 1 FastAPI /predict endpoint even when USE_MOCK === true,
 * and saves the returned Estimated Risk Score into the session's queue/history.
 */
export async function submitAssessment(patientId, uciFeatures, newSymptoms = false) {
  if (USE_MOCK) {
    const mlResponse = await mlClient.post('/predict', uciFeatures);
    const prediction = mlResponse.data;
    const patient = mockPatients.find((p) => p.id === Number(patientId));

    const newRecord = {
      id: Date.now(),
      patientId: Number(patientId),
      patientName: patient ? patient.name : `Patient #${patientId}`,
      assessedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      estimatedRiskScore: prediction.estimated_risk_score,
      category: prediction.category,
      newSymptoms,
      features: { ...uciFeatures },
    };
    mockAssessments = [...mockAssessments, newRecord];

    return {
      ...prediction,
      assessmentId: newRecord.id,
      patientName: newRecord.patientName,
    };
  }

  const response = await apiClient.post('/assessments', {
    patientId: Number(patientId),
    newSymptoms,
    ...uciFeatures,
  });
  return response.data;
}

export async function getWaitingQueue() {
  if (USE_MOCK) {
    return buildMockQueue();
  }
  const response = await apiClient.get('/queue');
  return response.data;
}

export async function getPatientHistory() {
  if (USE_MOCK) {
    return [...mockAssessments].reverse();
  }
  const response = await apiClient.get('/assessments/history');
  return response.data;
}

export async function getUsers() {
  if (USE_MOCK) {
    return [...mockUsersState];
  }
  const response = await apiClient.get('/admin/users');
  return response.data;
}

export async function createUser(userData) {
  if (USE_MOCK) {
    const cleanUsername = userData.username.trim().toLowerCase();
    if (mockUsersState.some((u) => u.username.toLowerCase() === cleanUsername)) {
      throw new Error('Username already exists.');
    }
    const created = {
      id: Date.now(),
      username: cleanUsername,
      fullName: userData.fullName.trim(),
      role: userData.role,
      active: true,
    };
    MOCK_PASSWORDS[cleanUsername] = userData.password;
    mockUsersState = [...mockUsersState, created];
    return created;
  }
  const response = await apiClient.post('/admin/users', userData);
  return response.data;
}

export async function toggleUserStatus(userId) {
  if (USE_MOCK) {
    mockUsersState = mockUsersState.map((u) =>
      u.id === userId ? { ...u, active: !u.active } : u
    );
    return mockUsersState.find((u) => u.id === userId);
  }
  const response = await apiClient.patch(`/admin/users/${userId}/toggle`);
  return response.data;
}
