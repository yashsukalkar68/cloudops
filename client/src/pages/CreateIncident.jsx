import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createIncident } from '../api/incidentApi';
import FormField from '../components/FormField';
import ErrorMessage from '../components/ErrorMessage';
import { CATEGORIES, PRIORITIES } from '../utils/constants';
import { getErrorMessage } from '../utils/errors';

const validate = ({ title, description }) => {
  const errors = {};
  if (!title.trim()) errors.title = 'Title is required';
  else if (title.length > 120) errors.title = 'Title cannot exceed 120 characters';
  if (!description.trim()) errors.description = 'Describe what is happening';
  else if (description.length > 2000) errors.description = 'Description cannot exceed 2000 characters';
  return errors;
};

export default function CreateIncident() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '', description: '', category: CATEGORIES[0], priority: 'Medium',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setServerError('');
    try {
      const incident = await createIncident({
        ...form, title: form.title.trim(), description: form.description.trim(),
      });
      navigate(`/incidents/${incident._id}`);
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <div className="narrow">
      <h1>Report an incident</h1>
      <p className="muted">Include what you saw, when it started and who is affected.</p>
      <ErrorMessage message={serverError} />
      <form onSubmit={handleSubmit} noValidate>
        <FormField label="Title" name="title" value={form.title} onChange={handleChange}
          error={errors.title} maxLength={120} placeholder="e.g. Checkout API returns 500 errors" />
        <FormField label="Description" name="description" as="textarea" value={form.description}
          onChange={handleChange} error={errors.description} maxLength={2000} />
        <div className="field-row">
          <FormField label="Category" name="category" as="select" options={CATEGORIES}
            value={form.category} onChange={handleChange} />
          <FormField label="Priority" name="priority" as="select" options={PRIORITIES}
            value={form.priority} onChange={handleChange} />
        </div>
        <button className="btn btn-primary" disabled={saving}>
          {saving ? 'Submitting…' : 'Submit incident'}
        </button>
      </form>
    </div>
  );
}
