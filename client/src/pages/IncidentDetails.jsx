import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  addComment, assignIncident, deleteIncident, fetchIncident, updatePriority, updateStatus,
} from '../api/incidentApi';
import { fetchEngineers } from '../api/userApi';
import { useAuth } from '../context/AuthContext';
import ActivityTimeline from '../components/ActivityTimeline';
import CommentForm from '../components/CommentForm';
import CommentList from '../components/CommentList';
import ErrorMessage from '../components/ErrorMessage';
import Loader from '../components/Loader';
import PriorityBadge from '../components/PriorityBadge';
import StatusBadge from '../components/StatusBadge';
import { PRIORITIES, STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/errors';
import { formatDate, shortId } from '../utils/format';

// What the assigned engineer can do next for each status
const ENGINEER_NEXT = {
  Open: { status: 'In Progress', label: 'Start investigation' },
  'In Progress': { status: 'Resolved', label: 'Mark as resolved' },
};

export default function IncidentDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [incident, setIncident] = useState(null);
  const [engineers, setEngineers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  const isAdmin = user.role === 'admin';
  const isEngineer = user.role === 'engineer';

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setLoadError('');
    fetchIncident(id)
      .then((data) => !ignore && setIncident(data))
      .catch((err) => !ignore && setLoadError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));
    return () => { ignore = true; };
  }, [id]);

  // Admins need the engineer list for the assign dropdown
  useEffect(() => {
    if (isAdmin) fetchEngineers().then(setEngineers).catch(() => setEngineers([]));
  }, [isAdmin]);

  // Runs one update call, shows its error if any, and stores the fresh incident
  const runAction = useCallback(async (apiCall) => {
    setBusy(true);
    setActionError('');
    try {
      setIncident(await apiCall());
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }, []);

  const handleDelete = async () => {
    if (!window.confirm('Delete this incident permanently? This cannot be undone.')) return;
    setBusy(true);
    try {
      await deleteIncident(id);
      navigate('/admin');
    } catch (err) {
      setActionError(getErrorMessage(err));
      setBusy(false);
    }
  };

  if (loading) return <Loader />;
  if (loadError) {
    return (
      <div className="empty">
        <h1>Cannot show this incident</h1>
        <ErrorMessage message={loadError} />
        <Link className="btn btn-primary" to="/">Back to start page</Link>
      </div>
    );
  }

  const nextStep = ENGINEER_NEXT[incident.status];
  const canWork = isAdmin || isEngineer;

  return (
    <div className="details">
      <div className="details-main">
        <p className="ref">{shortId(incident._id)}</p>
        <h1>{incident.title}</h1>
        <div className="badges">
          <StatusBadge status={incident.status} />
          <PriorityBadge priority={incident.priority} />
          <span className="badge badge-plain">{incident.category}</span>
        </div>

        <dl className="meta">
          <div><dt>Reported by</dt><dd>{incident.createdBy?.name}</dd></div>
          <div><dt>Assigned to</dt><dd>{incident.assignedTo?.name || 'Unassigned'}</dd></div>
          <div><dt>Created</dt><dd>{formatDate(incident.createdAt)}</dd></div>
          <div><dt>Last updated</dt><dd>{formatDate(incident.updatedAt)}</dd></div>
        </dl>

        <section>
          <h2>Description</h2>
          <p className="description">{incident.description}</p>
        </section>

        <section>
          <h2>Comments and notes</h2>
          <CommentList comments={incident.comments} />
          <CommentForm
            canAddNotes={canWork}
            onSubmit={async (text, type) => setIncident(await addComment(id, text, type))}
          />
        </section>
      </div>

      <aside className="details-side">
        {canWork && (
          <section className="panel">
            <h2>{isAdmin ? 'Manage' : 'Update'}</h2>
            <ErrorMessage message={actionError} />

            {isEngineer && (
              nextStep ? (
                <>
                  <button className="btn btn-primary btn-block" disabled={busy}
                    onClick={() => runAction(() => updateStatus(id, nextStep.status))}>
                    {busy ? 'Saving…' : nextStep.label}
                  </button>
                  {nextStep.status === 'Resolved' && (
                    <p className="field-hint">Add a resolution note first (note type: resolution).</p>
                  )}
                </>
              ) : (
                <p className="muted">No further actions for engineers. An administrator closes resolved incidents.</p>
              )
            )}

            {isAdmin && (
              <>
                <div className="field">
                  <label htmlFor="admin-status">Status</label>
                  <select id="admin-status" value={incident.status} disabled={busy}
                    onChange={(e) => runAction(() => updateStatus(id, e.target.value))}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="admin-priority">Priority</label>
                  <select id="admin-priority" value={incident.priority} disabled={busy}
                    onChange={(e) => runAction(() => updatePriority(id, e.target.value))}>
                    {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="admin-assign">Assigned engineer</label>
                  <select id="admin-assign" value={incident.assignedTo?._id || ''} disabled={busy}
                    onChange={(e) => e.target.value && runAction(() => assignIncident(id, e.target.value))}>
                    <option value="">{engineers.length ? 'Choose an engineer' : 'No engineers yet'}</option>
                    {engineers.map((eng) => <option key={eng._id} value={eng._id}>{eng.name}</option>)}
                  </select>
                </div>
                <button className="btn btn-danger btn-block" disabled={busy} onClick={handleDelete}>
                  Delete incident
                </button>
              </>
            )}
          </section>
        )}

        <section className="panel">
          <h2>Activity</h2>
          <ActivityTimeline history={incident.history} />
        </section>
      </aside>
    </div>
  );
}
