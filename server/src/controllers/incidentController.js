const Incident = require('../models/Incident');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const escapeRegex = require('../utils/escapeRegex');
const { assertValidTransition } = require('../services/incidentService');

// User fields shown wherever an incident refers to a user (never the password)
const USER_FIELDS = 'name email role';

const DETAIL_POPULATE = [
  { path: 'assignee', select: USER_FIELDS },
  { path: 'createdBy', select: USER_FIELDS },
  { path: 'timeline.by', select: USER_FIELDS },
  { path: 'timeline.fromAssignee', select: USER_FIELDS },
  { path: 'timeline.toAssignee', select: USER_FIELDS },
];

async function findIncidentOr404(id) {
  const incident = await Incident.findById(id);
  if (!incident) {
    throw new AppError(404, 'Incident not found');
  }
  return incident;
}

async function ensureUserExists(userId) {
  if (!(await User.exists({ _id: userId }))) {
    throw new AppError(400, 'Assignee does not exist');
  }
}

// POST /api/incidents: admin or engineer
async function createIncident(req, res) {
  const { assignee, ...fields } = req.body;

  if (assignee && req.user.role !== 'admin') {
    throw new AppError(403, 'Only admins can assign incidents');
  }
  if (assignee) {
    await ensureUserExists(assignee);
  }

  const now = new Date();
  const timeline = [{ type: 'created', toStatus: 'open', by: req.user._id, at: now }];
  if (assignee) {
    timeline.push({ type: 'assignee', fromAssignee: null, toAssignee: assignee, by: req.user._id, at: now });
  }

  const incident = await Incident.create({
    ...fields,
    status: 'open', // every incident starts open, whatever the client wants
    assignee: assignee || null,
    createdBy: req.user._id,
    timeline,
  });

  await incident.populate(DETAIL_POPULATE);
  res.status(201).json({ data: incident });
}

// GET /api/incidents: any logged-in user; search, filters and pagination
async function listIncidents(req, res) {
  const { page, limit, search, status, severity, service, assignee } = req.validatedQuery;

  // The filter is built only from validated values, never from raw req.query,
  // so a client cannot inject MongoDB operators such as { "$ne": null }
  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.affectedService = new RegExp(`^${escapeRegex(service)}$`, 'i');

  if (assignee === 'me') filter.assignee = req.user._id;
  else if (assignee === 'unassigned') filter.assignee = null;
  else if (assignee) filter.assignee = assignee;

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: pattern }, { description: pattern }, { affectedService: pattern }];
  }

  // Run the page query and the total count at the same time
  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline') // the list does not need the history; keeps responses small
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('assignee', USER_FIELDS)
      .populate('createdBy', USER_FIELDS),
    Incident.countDocuments(filter),
  ]);

  res.json({
    data: incidents,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// GET /api/incidents/:id: any logged-in user
async function getIncident(req, res) {
  const incident = await Incident.findById(req.params.id).populate(DETAIL_POPULATE);
  if (!incident) {
    throw new AppError(404, 'Incident not found');
  }
  res.json({ data: incident });
}

// PATCH /api/incidents/:id: admin; title, description, severity, affectedService only
async function updateIncident(req, res) {
  const incident = await findIncidentOr404(req.params.id);
  incident.set(req.body);
  await incident.save();
  await incident.populate(DETAIL_POPULATE);
  res.json({ data: incident });
}

// PATCH /api/incidents/:id/status: admin, or the engineer the incident is assigned to
async function changeStatus(req, res) {
  const incident = await findIncidentOr404(req.params.id);

  const isAdmin = req.user.role === 'admin';
  const isAssignee = incident.assignee !== null && incident.assignee.equals(req.user._id);
  if (!isAdmin && !isAssignee) {
    throw new AppError(403, 'Only an admin or the assigned engineer can change the status');
  }

  const from = incident.status;
  const to = req.body.status;
  assertValidTransition(from, to); // throws 409 if the move is not allowed

  const now = new Date();
  incident.status = to;
  // Resolving records the time; any other status (only reopening, in practice) clears it
  incident.resolvedAt = to === 'resolved' ? now : null;
  incident.timeline.push({ type: 'status', fromStatus: from, toStatus: to, by: req.user._id, at: now });

  await incident.save();
  await incident.populate(DETAIL_POPULATE);
  res.json({ data: incident });
}

// PATCH /api/incidents/:id/assign: admin; body { assignee: userId | null }
async function assignIncident(req, res) {
  const incident = await findIncidentOr404(req.params.id);
  const newAssignee = req.body.assignee; // a user id, or null to unassign
  const currentAssignee = incident.assignee ? incident.assignee.toString() : null;

  if (newAssignee === currentAssignee) {
    throw new AppError(
      409,
      newAssignee ? 'Incident is already assigned to this user' : 'Incident is already unassigned'
    );
  }
  if (newAssignee) {
    await ensureUserExists(newAssignee);
  }

  incident.assignee = newAssignee;
  incident.timeline.push({
    type: 'assignee',
    fromAssignee: currentAssignee,
    toAssignee: newAssignee,
    by: req.user._id,
    at: new Date(),
  });

  await incident.save();
  await incident.populate(DETAIL_POPULATE);
  res.json({ data: incident });
}

// DELETE /api/incidents/:id: admin
async function deleteIncident(req, res) {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) {
    throw new AppError(404, 'Incident not found');
  }
  res.status(204).end();
}

module.exports = {
  createIncident,
  listIncidents,
  getIncident,
  updateIncident,
  changeStatus,
  assignIncident,
  deleteIncident,
};
