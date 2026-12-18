import { Link } from 'react-router-dom';
import PriorityBadge from './PriorityBadge';
import StatusBadge from './StatusBadge';
import { formatDate, shortId } from '../utils/format';

// extraColumn (optional): { header: 'Actions', render: (incident) => JSX }
export default function IncidentTable({ incidents, showReporter = false, extraColumn }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Ref</th>
            <th>Title</th>
            <th>Category</th>
            <th>Priority</th>
            <th>Status</th>
            {showReporter && <th>Reported by</th>}
            <th>Assigned to</th>
            <th>Created</th>
            {extraColumn && <th>{extraColumn.header}</th>}
          </tr>
        </thead>
        <tbody>
          {incidents.map((incident) => (
            <tr key={incident._id} className={`row-${incident.priority.toLowerCase()}`}>
              <td className="ref">{shortId(incident._id)}</td>
              <td><Link to={`/incidents/${incident._id}`}>{incident.title}</Link></td>
              <td>{incident.category}</td>
              <td><PriorityBadge priority={incident.priority} /></td>
              <td><StatusBadge status={incident.status} /></td>
              {showReporter && <td>{incident.createdBy?.name}</td>}
              <td>{incident.assignedTo?.name || <span className="muted">Unassigned</span>}</td>
              <td className="nowrap">{formatDate(incident.createdAt)}</td>
              {extraColumn && <td>{extraColumn.render(incident)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
