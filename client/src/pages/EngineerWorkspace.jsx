import { useState } from 'react';
import { updateStatus } from '../api/incidentApi';
import useIncidentList from '../hooks/useIncidentList';
import IncidentFilters from '../components/IncidentFilters';
import IncidentTable from '../components/IncidentTable';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';
import { STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/errors';

const NO_FILTERS = { search: '', status: '', priority: '', category: '' };

export default function EngineerWorkspace() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const { incidents, loading, error, reload } = useIncidentList(filters);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const startWork = async (incident) => {
    setBusyId(incident._id);
    setActionError('');
    try {
      await updateStatus(incident._id, 'In Progress');
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const countOf = (status) => incidents.filter((i) => i.status === status).length;
  const unfiltered = !Object.values(filters).some(Boolean);

  return (
    <>
      <div className="page-head">
        <h1>My workspace</h1>
      </div>
      {unfiltered && !loading && incidents.length > 0 && (
        <ul className="summary">
          {STATUSES.map((status) => (
            <li key={status}><strong>{countOf(status)}</strong> {status}</li>
          ))}
        </ul>
      )}
      <IncidentFilters filters={filters} onChange={setFilters} />
      <ErrorMessage message={error || actionError} />
      {loading && <Loader />}
      {!loading && !error && incidents.length === 0 && (
        <div className="empty">
          <h2>{unfiltered ? 'Nothing assigned to you' : 'No incidents match these filters'}</h2>
          {unfiltered && <p>Incidents appear here once an administrator assigns them to you.</p>}
        </div>
      )}
      {incidents.length > 0 && (
        <IncidentTable
          incidents={incidents}
          showReporter
          extraColumn={{
            header: 'Quick action',
            render: (incident) =>
              incident.status === 'Open' ? (
                <button className="btn btn-small" disabled={busyId === incident._id}
                  onClick={() => startWork(incident)}>
                  {busyId === incident._id ? 'Starting…' : 'Start work'}
                </button>
              ) : <span className="muted">Open to update</span>,
          }}
        />
      )}
    </>
  );
}
