const mongoose = require('mongoose');

const { Schema } = mongoose;
const { ObjectId } = Schema.Types;

const STATUSES = ['open', 'investigating', 'resolved'];
const TIMELINE_TYPES = ['created', 'status', 'assignee'];

// One entry per event. Status entries use fromStatus/toStatus; assignee entries use
// fromAssignee/toAssignee (null means unassigned). "by" is who did it, "at" is when.
const timelineEntrySchema = new Schema(
  {
    type: { type: String, enum: TIMELINE_TYPES, required: true },
    fromStatus: { type: String, enum: STATUSES },
    toStatus: { type: String, enum: STATUSES },
    fromAssignee: { type: ObjectId, ref: 'User' },
    toAssignee: { type: ObjectId, ref: 'User' },
    by: { type: ObjectId, ref: 'User', required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const incidentSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    // 1 = low ... 4 = critical
    severity: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
      validate: { validator: Number.isInteger, message: 'Severity must be a whole number' },
    },
    affectedService: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'open' },
    assignee: { type: ObjectId, ref: 'User', default: null },
    createdBy: { type: ObjectId, ref: 'User', required: true },
    // Set when the incident becomes resolved, cleared when it is reopened.
    // Used for the dashboard's average resolution time.
    resolvedAt: { type: Date, default: null },
    // Embedded: the history is small and always shown together with the incident
    timeline: { type: [timelineEntrySchema], default: [] },
  },
  {
    timestamps: true,
    // save() fails with a VersionError if someone else saved the incident after we
    // loaded it, so two simultaneous changes cannot silently overwrite each other
    optimisticConcurrency: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes for the list filters and the default newest-first sort
incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ assignee: 1 });
incidentSchema.index({ createdAt: -1 });

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = Incident;
module.exports.STATUSES = STATUSES;
