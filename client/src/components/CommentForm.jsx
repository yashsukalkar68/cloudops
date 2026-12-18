import { useState } from 'react';
import FormField from './FormField';
import { getErrorMessage } from '../utils/errors';
import ErrorMessage from './ErrorMessage';

const TYPE_OPTIONS = ['comment', 'investigation', 'resolution'];

// canAddNotes: engineers and admins can also add investigation/resolution notes
export default function CommentForm({ onSubmit, canAddNotes }) {
  const [text, setText] = useState('');
  const [type, setType] = useState('comment');
  const [fieldError, setFieldError] = useState('');
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!text.trim()) return setFieldError('Write something before posting');
    if (text.length > 1000) return setFieldError('Keep it under 1000 characters');
    setFieldError('');
    setServerError('');
    setSaving(true);
    try {
      await onSubmit(text.trim(), type);
      setText('');
      setType('comment');
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="comment-form">
      <ErrorMessage message={serverError} />
      {canAddNotes && (
        <FormField
          label="Note type" name="noteType" as="select" options={TYPE_OPTIONS}
          value={type} onChange={(e) => setType(e.target.value)}
        />
      )}
      <FormField
        label={canAddNotes ? 'Note' : 'Add a comment'} name="commentText" as="textarea"
        value={text} onChange={(e) => setText(e.target.value)} error={fieldError}
        maxLength={1000}
      />
      <button className="btn btn-primary" disabled={saving}>
        {saving ? 'Posting…' : 'Post'}
      </button>
    </form>
  );
}
