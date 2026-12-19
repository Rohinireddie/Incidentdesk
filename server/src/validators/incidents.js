const { z } = require('zod');
const { SEVERITIES, STATUSES } = require('../models/Incident');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

const create = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  description: z.string().trim().max(2000).optional().default(''),
  service: z.string().trim().min(1, 'Service is required').max(60),
  severity: z.enum(SEVERITIES).optional().default('medium'),
  assignee: objectId.nullable().optional(),
});

const update = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().max(2000),
    service: z.string().trim().min(1).max(60),
    severity: z.enum(SEVERITIES),
    assignee: objectId.nullable(),
  })
  .partial()
  .refine((o) => Object.keys(o).length > 0, { message: 'Provide at least one field to update' });

const changeStatus = z.object({ status: z.enum(STATUSES) });

const addNote = z.object({
  message: z.string().trim().min(1, 'Note cannot be empty').max(1000),
});

const listQuery = z.object({
  status: z.enum(STATUSES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  service: z.string().trim().max(60).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['newest', 'oldest', 'severity']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

module.exports = { create, update, changeStatus, addNote, listQuery, objectId };
