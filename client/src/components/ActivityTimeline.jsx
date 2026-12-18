import { formatDate } from '../utils/format';

export default function ActivityTimeline({ history }) {
  return (
    <ol className="timeline">
      {history.map((entry) => (
        <li key={entry._id}>
          <div>
            <strong>{entry.action}</strong>
            {entry.details && <span> – {entry.details}</span>}
          </div>
          <div className="muted">
            {entry.actor?.name} · {formatDate(entry.createdAt)}
          </div>
        </li>
      ))}
    </ol>
  );
}
