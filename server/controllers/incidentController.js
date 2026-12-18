const Incident = require('../models/Incident');
const User = require('../models/User');

// Replaces stored user IDs with names so the UI can display them
const POPULATE = [
  { path: 'createdBy', select: 'name email' },
  { path: 'assignedTo', select: 'name email' },
  { path: 'comments.author', select: 'name role' },
  { path: 'history.actor', select: 'name role' },
];

// Engineers may only make these moves. Admins can set any status.
const ENGINEER_MOVES = { Open: ['In Progress'], 'In Progress': ['Resolved'] };

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The central permission rule: who may see or touch this incident?
const canAccess = (user, incident) => {
  if (user.role === 'admin') return true;
  if (user.role === 'employee') return incident.createdBy.equals(user._id);
  if (user.role === 'engineer') {
    return Boolean(incident.assignedTo) && incident.assignedTo.equals(user._id);
  }
  return false;
};

const addHistory = (incident, actor, action, details = '') => {
  incident.history.push({ actor: actor._id, action, details });
};

// Loads an incident and checks access. Sends 404/403 itself and returns null on failure.
const findAccessibleIncident = async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    res.status(404).json({ message: 'Incident not found' });
    return null;
  }
  if (!canAccess(req.user, incident)) {
    res.status(403).json({ message: 'You do not have access to this incident' });
    return null;
  }
  return incident;
};

const saveAndRespond = async (incident, res, statusCode = 200) => {
  await incident.save();
  await incident.populate(POPULATE);
  res.status(statusCode).json({ incident });
};

// POST /api/incidents (employee)
const createIncident = async (req, res, next) => {
  try {
    const { title, description, category, priority } = req.body;
    const incident = new Incident({
      title,
      description,
      category,
      priority, // if undefined, the schema default (Medium) applies
      createdBy: req.user._id,
    });
    addHistory(incident, req.user, 'Incident created', `Category: ${category}`);
    await saveAndRespond(incident, res, 201);
  } catch (error) {
    next(error);
  }
};

// GET /api/incidents?status=&priority=&category=&search=
const listIncidents = async (req, res, next) => {
  try {
    const filter = {};

    if (req.user.role === 'employee') filter.createdBy = req.user._id;
    if (req.user.role === 'engineer') filter.assignedTo = req.user._id;

    // Only accept plain strings so ?status[$ne]=x cannot inject Mongo operators
    const { status, priority, category, search } = req.query;
    if (typeof status === 'string' && status) filter.status = status;
    if (typeof priority === 'string' && priority) filter.priority = priority;
    if (typeof category === 'string' && category) filter.category = category;
    if (typeof search === 'string' && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const incidents = await Incident.find(filter)
      .select('-comments -history')
      .populate('createdBy', 'name email')
      .populate('assignedTo', 'name email')
      .sort('-createdAt');

    res.json({ count: incidents.length, incidents });
  } catch (error) {
    next(error);
  }
};

// GET /api/incidents/:id (owner / assignee / admin)
const getIncident = async (req, res, next) => {
  try {
    const incident = await findAccessibleIncident(req, res);
    if (!incident) return;
    await incident.populate(POPULATE);
    res.json({ incident });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/incidents/:id/status (assigned engineer, admin)
const updateStatus = async (req, res, next) => {
  try {
    const incident = await findAccessibleIncident(req, res);
    if (!incident) return;

    const oldStatus = incident.status;
    const newStatus = req.body.status;

    if (newStatus === oldStatus) {
      return res.status(400).json({ message: `Incident is already ${oldStatus}` });
    }
    if (req.user.role === 'engineer') {
      const allowed = ENGINEER_MOVES[oldStatus] || [];
      if (!allowed.includes(newStatus)) {
        return res.status(403).json({
          message: `Engineers cannot move an incident from ${oldStatus} to ${newStatus}`,
        });
      }
    }
    if (newStatus === 'Resolved' && !incident.comments.some((c) => c.type === 'resolution')) {
      return res.status(400).json({ message: 'Add a resolution note before marking Resolved' });
    }

    incident.status = newStatus;
    addHistory(incident, req.user, 'Status changed', `${oldStatus} → ${newStatus}`);
    await saveAndRespond(incident, res);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/incidents/:id/priority (admin)
const updatePriority = async (req, res, next) => {
  try {
    const incident = await findAccessibleIncident(req, res);
    if (!incident) return;

    const oldPriority = incident.priority;
    const newPriority = req.body.priority;
    if (newPriority === oldPriority) {
      return res.status(400).json({ message: `Priority is already ${oldPriority}` });
    }

    incident.priority = newPriority;
    addHistory(incident, req.user, 'Priority changed', `${oldPriority} → ${newPriority}`);
    await saveAndRespond(incident, res);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/incidents/:id/assign (admin)
const assignIncident = async (req, res, next) => {
  try {
    const incident = await findAccessibleIncident(req, res);
    if (!incident) return;

    const engineer = await User.findById(req.body.engineerId);
    if (!engineer || engineer.role !== 'engineer') {
      return res.status(400).json({ message: 'Selected user is not an engineer' });
    }

    incident.assignedTo = engineer._id;
    addHistory(incident, req.user, 'Assigned', `Assigned to ${engineer.name}`);
    await saveAndRespond(incident, res);
  } catch (error) {
    next(error);
  }
};

// POST /api/incidents/:id/comments
const addComment = async (req, res, next) => {
  try {
    const incident = await findAccessibleIncident(req, res);
    if (!incident) return;

    const type = req.body.type || 'comment';
    if (type !== 'comment' && req.user.role === 'employee') {
      return res.status(403).json({ message: 'Employees can only add normal comments' });
    }

    incident.comments.push({ author: req.user._id, text: req.body.text, type });
    addHistory(incident, req.user, type === 'comment' ? 'Comment added' : `${type} note added`);
    await saveAndRespond(incident, res, 201);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/incidents/:id (admin)
const deleteIncident = async (req, res, next) => {
  try {
    const incident = await Incident.findByIdAndDelete(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json({ message: 'Incident deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createIncident, listIncidents, getIncident, updateStatus,
  updatePriority, assignIncident, addComment, deleteIncident,
};
