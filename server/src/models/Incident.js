const mongoose = require('mongoose');
const toJSON = require('./toJSON');

const SEVERITIES = ['low', 'medium', 'high', 'critical'];
const STATUSES = ['open', 'investigating', 'resolved'];

// Allowed status transitions (a simple workflow state machine).
const TRANSITIONS = {
  open: ['investigating', 'resolved'],
  investigating: ['open', 'resolved'],
  resolved: ['open'], // reopen
};

const timelineSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['note', 'status_change', 'created'], default: 'note' },
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, toJSON }
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    service: { type: String, required: true, trim: true, maxlength: 60 },
    severity: { type: String, enum: SEVERITIES, default: 'medium', index: true },
    status: { type: String, enum: STATUSES, default: 'open', index: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
    timeline: { type: [timelineSchema], default: [] },
  },
  { timestamps: true, toJSON }
);

incidentSchema.index({ createdAt: -1 });

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = Incident;
module.exports.SEVERITIES = SEVERITIES;
module.exports.STATUSES = STATUSES;
module.exports.TRANSITIONS = TRANSITIONS;
