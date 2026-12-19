const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const escapeRegex = require('../utils/escapeRegex');
const { SEVERITIES, STATUSES, TRANSITIONS } = Incident;

const POPULATE = [
  { path: 'createdBy', select: 'name email' },
  { path: 'assignee', select: 'name email' },
];

const SEVERITY_RANK = { critical: 4, high: 3, medium: 2, low: 1 };

async function findOr404(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw ApiError.notFound('Incident not found');
  return incident;
}

async function assertAssigneeExists(assignee) {
  if (assignee && !(await User.exists({ _id: assignee }))) {
    throw ApiError.badRequest('Assignee does not exist');
  }
}

const serialize = async (incident) => {
  await incident.populate(POPULATE);
  return incident.toJSON();
};

exports.list = async (req, res) => {
  const { status, severity, service, q, sort, page, limit } = req.valid.query;

  const filter = {};
  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.service = new RegExp(`^${escapeRegex(service)}$`, 'i');
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { service: rx }];
  }

  const total = await Incident.countDocuments(filter);
  let items;
  if (sort === 'severity') {
    // Severity is a string enum, so rank it in memory for the current page window.
    const all = await Incident.find(filter).populate(POPULATE).sort({ createdAt: -1 });
    all.sort((a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity]);
    items = all.slice((page - 1) * limit, page * limit);
  } else {
    items = await Incident.find(filter)
      .populate(POPULATE)
      .sort({ createdAt: sort === 'oldest' ? 1 : -1 })
      .skip((page - 1) * limit)
      .limit(limit);
  }

  // The list view does not need the full timeline.
  const data = items.map((i) => {
    const o = i.toJSON();
    o.timelineCount = o.timeline.length;
    delete o.timeline;
    return o;
  });

  res.json({
    items: data,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
};

exports.create = async (req, res) => {
  const { title, description, service, severity, assignee } = req.valid.body;
  await assertAssigneeExists(assignee);
  const incident = await Incident.create({
    title,
    description,
    service,
    severity,
    assignee: assignee || null,
    createdBy: req.user._id,
    timeline: [
      {
        type: 'created',
        message: `Incident opened with ${severity} severity`,
        author: req.user._id,
        authorName: req.user.name,
      },
    ],
  });
  res.status(201).json({ incident: await serialize(incident) });
};

exports.get = async (req, res) => {
  const incident = await findOr404(req.params.id);
  res.json({ incident: await serialize(incident) });
};

exports.update = async (req, res) => {
  const incident = await findOr404(req.params.id);
  const changes = req.valid.body;
  if ('assignee' in changes) await assertAssigneeExists(changes.assignee);
  incident.set(changes);
  await incident.save();
  res.json({ incident: await serialize(incident) });
};

exports.changeStatus = async (req, res) => {
  const incident = await findOr404(req.params.id);
  const next = req.valid.body.status;
  if (next === incident.status) throw ApiError.badRequest(`Incident is already ${next}`);
  if (!TRANSITIONS[incident.status].includes(next)) {
    throw ApiError.badRequest(`Cannot move an incident from ${incident.status} to ${next}`);
  }
  const prev = incident.status;
  incident.status = next;
  incident.resolvedAt = next === 'resolved' ? new Date() : null;
  incident.timeline.push({
    type: 'status_change',
    message: `Status changed from ${prev} to ${next}`,
    author: req.user._id,
    authorName: req.user.name,
  });
  await incident.save();
  res.json({ incident: await serialize(incident) });
};

exports.addNote = async (req, res) => {
  const incident = await findOr404(req.params.id);
  incident.timeline.push({
    type: 'note',
    message: req.valid.body.message,
    author: req.user._id,
    authorName: req.user.name,
  });
  await incident.save();
  res.status(201).json({ incident: await serialize(incident) });
};

exports.remove = async (req, res) => {
  const incident = await findOr404(req.params.id);
  if (String(incident.createdBy) !== String(req.user._id)) {
    throw ApiError.forbidden('Only the reporter can delete an incident');
  }
  await incident.deleteOne();
  res.status(204).end();
};

exports.stats = async (_req, res) => {
  const [byStatusRaw, bySeverityRaw, mttr, total] = await Promise.all([
    Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Incident.aggregate([
      { $match: { status: { $ne: 'resolved' } } },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]),
    Incident.aggregate([
      { $match: { status: 'resolved', resolvedAt: { $ne: null } } },
      { $group: { _id: null, avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
    ]),
    Incident.countDocuments(),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  byStatusRaw.forEach((r) => { byStatus[r._id] = r.count; });
  const activeBySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
  bySeverityRaw.forEach((r) => { activeBySeverity[r._id] = r.count; });

  res.json({
    total,
    byStatus,
    activeBySeverity,
    avgResolutionMinutes: mttr.length ? Math.round(mttr[0].avgMs / 60000) : null,
  });
};

