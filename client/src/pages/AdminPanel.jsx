import { useEffect, useState } from 'react';
import { assignIncident, updatePriority } from '../api/incidentApi';
import { fetchEngineers, fetchUsers, updateUserRole } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import useIncidentList from '../hooks/useIncidentList';
import ErrorMessage from '../components/ErrorMessage';
import IncidentFilters from '../components/IncidentFilters';
import IncidentTable from '../components/IncidentTable';
import Loader from '../components/Loader';
import { PRIORITIES, ROLES } from '../utils/constants';
import { getErrorMessage } from '../utils/errors';
import { formatDate } from '../utils/format';

const NO_FILTERS = { search: '', status: '', priority: '', category: '' };

function IncidentsTab() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const { incidents, loading, error, reload } = useIncidentList(filters);
  const [engineers, setEngineers] = useState([]);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    fetchEngineers().then(setEngineers).catch((err) => setActionError(getErrorMessage(err)));
  }, []);

  const runRowAction = async (incidentId, apiCall) => {
    setBusyId(incidentId);
    setActionError('');
    try {
      await apiCall();
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <IncidentFilters filters={filters} onChange={setFilters} />
      <ErrorMessage message={error || actionError} />
      {loading && <Loader />}
      {!loading && !error && incidents.length === 0 && (
        <div className="empty"><h2>No incidents found</h2></div>
      )}
      {incidents.length > 0 && (
        <IncidentTable
          incidents={incidents}
          showReporter
          extraColumn={{
            header: 'Assign / priority',
            render: (incident) => (
              <div className="inline-controls">
                <select aria-label={`Assign ${incident.title}`} disabled={busyId === incident._id}
                  value={incident.assignedTo?._id || ''}
                  onChange={(e) => e.target.value &&
                    runRowAction(incident._id, () => assignIncident(incident._id, e.target.value))}>
                  <option value="">{engineers.length ? 'Assign…' : 'No engineers'}</option>
                  {engineers.map((eng) => <option key={eng._id} value={eng._id}>{eng.name}</option>)}
                </select>
                <select aria-label={`Priority of ${incident.title}`} disabled={busyId === incident._id}
                  value={incident.priority}
                  onChange={(e) =>
                    runRowAction(incident._id, () => updatePriority(incident._id, e.target.value))}>
                  {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
            ),
          }}
        />
      )}
    </>
  );
}

function UsersTab() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    fetchUsers()
      .then(setUsers)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const changeRole = async (userId, role) => {
    setBusyId(userId);
    setError('');
    try {
      const updated = await updateUserRole(userId, role);
      setUsers((list) => list.map((u) => (u._id === userId ? updated : u)));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <Loader />;
  return (
    <>
      <ErrorMessage message={error} />
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th><th>Registered</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}{u._id === me.id && <span className="muted"> (you)</span>}</td>
                <td>{u.email}</td>
                <td>
                  <select aria-label={`Role for ${u.name}`} value={u.role}
                    disabled={u._id === me.id || busyId === u._id}
                    onChange={(e) => changeRole(u._id, e.target.value)}>
                    {ROLES.map((r) => <option key={r}>{r}</option>)}
                  </select>
                </td>
                <td className="nowrap">{formatDate(u.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminPanel() {
  const [tab, setTab] = useState('incidents');

  return (
    <>
      <div className="page-head"><h1>Manage</h1></div>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'incidents'}
          className={tab === 'incidents' ? 'tab active' : 'tab'} onClick={() => setTab('incidents')}>
          Incidents
        </button>
        <button role="tab" aria-selected={tab === 'users'}
          className={tab === 'users' ? 'tab active' : 'tab'} onClick={() => setTab('users')}>
          Users
        </button>
      </div>
      {tab === 'incidents' ? <IncidentsTab /> : <UsersTab />}
    </>
  );
}
