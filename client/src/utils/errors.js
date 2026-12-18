// Turns an Axios error into a message a person can read
export const getErrorMessage = (error) => {
  if (error.response) {
    const { message, errors } = error.response.data || {};
    if (errors && errors.length) return errors.map((e) => e.message).join('. ');
    return message || 'Something went wrong. Please try again.';
  }
  if (error.request) return 'Cannot reach the server. Check that the backend is running.';
  return error.message;
};
