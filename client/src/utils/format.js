export const formatDate = (isoString) =>
  new Date(isoString).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// Short, readable reference built from the MongoDB id
export const shortId = (id) => `INC-${id.slice(-6).toUpperCase()}`;

export const slug = (text) => text.toLowerCase().replace(/\s+/g, '-');
