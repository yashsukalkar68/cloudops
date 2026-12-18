// One labelled input, textarea or select with its error message.
// Usage: <FormField label="Email" name="email" value={...} onChange={...} error={...} />
export default function FormField({
  label, name, value, onChange, error, as = 'input', options = [], hint, ...rest
}) {
  const id = `field-${name}`;
  const props = {
    id,
    name,
    value,
    onChange,
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? `${id}-error` : undefined,
    className: error ? 'has-error' : '',
    ...rest,
  };

  let control;
  if (as === 'select') {
    control = (
      <select {...props}>
        {options.map((option) => (
          <option key={option} value={option}>{option}</option>
        ))}
      </select>
    );
  } else if (as === 'textarea') {
    control = <textarea rows={5} {...props} />;
  } else {
    control = <input {...props} />;
  }

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {control}
      {hint && !error && <p className="field-hint">{hint}</p>}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}
