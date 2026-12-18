import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import useIncidentList from '../hooks/useIncidentList';
import IncidentFilters from '../components/IncidentFilters';
import IncidentTable from '../components/IncidentTable';
import Loader from '../components/Loader';
import ErrorMessage from '../components/ErrorMessage';

const NO_FILTERS = { search: '', status: '', priority: '', category: '' };

export default function IncidentList() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(NO_FILTERS);
  const { incidents, loading, error } = useIncidentList(filters);
  const isEmployee = user.role === 'employee';
  const filtering = Object.values(filters).some(Boolean);

  return (
    <>
      <div className="page-head">
        <h1>{isEmployee ? 'My incidents' : 'All incidents'}</h1>
        {isEmployee && <Link className="btn btn-primary" to="/incidents/new">Report incident</Link>}
      </div>
      <IncidentFilters filters={filters} onChange={setFilters} />
      <ErrorMessage message={error} />
      {loading && <Loader />}
      {!loading && !error && incidents.length === 0 && (
        <div className="empty">
          <h2>{filtering ? 'No incidents match these filters' : 'No incidents yet'}</h2>
          {isEmployee && !filtering && <p>Something broken? Report it and an engineer will pick it up.</p>}
        </div>
      )}
      {incidents.length > 0 && <IncidentTable incidents={incidents} showReporter={!isEmployee} />}
    </>
  );
}
