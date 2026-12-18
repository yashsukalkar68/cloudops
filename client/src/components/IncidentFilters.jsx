import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';

export default function IncidentFilters({ filters, onChange }) {
  const set = (key) => (event) => onChange({ ...filters, [key]: event.target.value });
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="filters">
      <input
        type="search"
        placeholder="Search title or description"
        aria-label="Search incidents"
        value={filters.search}
        onChange={set('search')}
      />
      <select aria-label="Filter by status" value={filters.status} onChange={set('status')}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select aria-label="Filter by priority" value={filters.priority} onChange={set('priority')}>
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
      </select>
      <select aria-label="Filter by category" value={filters.category} onChange={set('category')}>
        <option value="">All categories</option>
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      {hasFilters && (
        <button
          className="btn btn-ghost"
          onClick={() => onChange({ search: '', status: '', priority: '', category: '' })}
        >
          Clear
        </button>
      )}
    </div>
  );
}
