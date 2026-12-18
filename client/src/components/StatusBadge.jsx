import { slug } from '../utils/format';

export default function StatusBadge({ status }) {
  return <span className={`badge status-${slug(status)}`}>{status}</span>;
}
