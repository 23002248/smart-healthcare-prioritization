import { useEffect, useState } from 'react';
import { createUser, getUsers, toggleUserStatus } from '../services/api';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    role: 'NURSE',
    password: '',
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function loadUsers() {
    try {
      const list = await getUsers();
      setUsers(list);
    } catch {
      setError('Failed to fetch users.');
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function handleCreateUser(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const created = await createUser(form);
      setMessage(`Created user "${created.username}" (${created.role}).`);
      setForm({ username: '', fullName: '', role: 'NURSE', password: '' });
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not create user.');
    }
  }

  async function handleToggle(userId) {
    setError('');
    try {
      await toggleUserStatus(userId);
      await loadUsers();
    } catch {
      setError('Failed to update user status.');
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin User Management</h1>
          <p className="page-subtitle">
            Manage clinical and administrative staff accounts (`ADMIN`, `DOCTOR`, `NURSE`).
          </p>
        </div>
      </div>

      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="grid-2">
        <section className="card">
          <h2 className="card-title">Create Staff Account</h2>
          <form onSubmit={handleCreateUser}>
            <div className="form-group">
              <label className="form-label" htmlFor="u-name">Username</label>
              <input
                id="u-name"
                type="text"
                className="form-control"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="e.g., dr_patel"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u-full">Full Name</label>
              <input
                id="u-full"
                type="text"
                className="form-control"
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g., Dr. Vikram Patel"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u-role">Role</label>
              <select
                id="u-role"
                className="form-control"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="NURSE">NURSE</option>
                <option value="DOCTOR">DOCTOR</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u-pass">Temporary Password</label>
              <input
                id="u-pass"
                type="password"
                className="form-control"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                minLength={6}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary">
              Create User
            </button>
          </form>
        </section>

        <section className="card">
          <h2 className="card-title">Registered Accounts ({users.length})</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Full Name</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.username}</strong></td>
                    <td>{u.fullName}</td>
                    <td>{u.role}</td>
                    <td>
                      <span className={u.active ? 'badge badge-low' : 'badge badge-high'}>
                        {u.active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleToggle(u.id)}
                      >
                        {u.active ? 'Disable' : 'Enable'}
                      </button>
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
