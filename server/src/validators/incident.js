const { z } = require('zod');
const { STATUSES } = require('../models/Incident');

// A MongoDB ObjectId: 24 hexadecimal characters
const objectId = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-f\d]{24}$/, 'Must be a valid id');

const title = z
  .string({ error: 'Title is required' })
  .trim()
  .min(3, 'Title must be at least 3 characters')
  .max(200, 'Title is too long');
const description = z
  .string({ error: 'Description is required' })
  .trim()
  .min(1, 'Description is required')
  .max(5000, 'Description is too long');
const severity = z
  .number({ error: 'Severity must be a number from 1 to 4' })
  .int('Severity must be a whole number')
  .min(1, 'Severity must be from 1 to 4')
  .max(4, 'Severity must be from 1 to 4');
const affectedService = z
  .string({ error: 'Affected service is required' })
  .trim()
  .min(1, 'Affected service is required')
  .max(100, 'Affected service is too long');
const status = z.enum(STATUSES, { error: `Status must be one of: ${STATUSES.join(', ')}` });

// strictObject rejects unknown keys with 400 instead of silently ignoring them.
// So "status" sent here is an error, not a hidden way around the status flow.
const createIncidentSchema = z.strictObject({
  title,
  description,
  severity,
  affectedService,
  // Only admins may send this; the controller enforces that
  assignee: objectId.nullable().optional(),
});

// Admin edit: fields only. Status and assignee change through their own routes,
// so the flow rules and the timeline are always applied.
const updateIncidentSchema = z
  .strictObject({
    title: title.optional(),
    description: description.optional(),
    severity: severity.optional(),
    affectedService: affectedService.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');

const changeStatusSchema = z.strictObject({ status });

// null unassigns the incident
const assignSchema = z.strictObject({
  assignee: objectId.nullable({ error: 'Assignee must be a user id or null' }),
});

// Query strings are always text, so numbers are converted with z.coerce
const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1, 'Page must be 1 or more').default(1),
  limit: z.coerce.number().int().min(1).max(100, 'Limit must be at most 100').default(10),
  search: z.string().trim().max(100, 'Search is too long').optional(),
  status: status.optional(),
  severity: z.coerce.number().int().min(1).max(4, 'Severity must be from 1 to 4').optional(),
  service: z.string().trim().max(100).optional(),
  // "me" = assigned to the logged-in user, "unassigned" = nobody, or a user id
  assignee: z.union([z.literal('me'), z.literal('unassigned'), objectId]).optional(),
});

module.exports = {
  objectId,
  createIncidentSchema,
  updateIncidentSchema,
  changeStatusSchema,
  assignSchema,
  listQuerySchema,
};
