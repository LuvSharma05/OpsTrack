const AppError = require('../utils/AppError');

/**
 * Status transition rules for incidents.
 *
 * Flow: open -> investigating -> resolved, and a resolved incident can only be
 * reopened to open. Every other change is rejected, including staying on the same
 * status. Admins follow the same flow; there is no way to skip a step.
 *
 * The rules are data: each status maps to the statuses it may change to.
 * Changing the flow later means editing this map, not adding if statements.
 */
const ALLOWED_TRANSITIONS = Object.freeze({
  open: ['investigating'],
  investigating: ['resolved'],
  resolved: ['open'],
});

/**
 * Returns normally when `from -> to` is allowed; throws a 409 AppError otherwise.
 *
 * 409 Conflict: the request is valid, but it conflicts with the incident's current
 * state. (An unknown status value never gets here: zod rejects it with 400 first.)
 *
 * Who may change the status (admin or the assigned engineer) is checked in the
 * controller before this runs; resolvedAt and the timeline are updated there after.
 */
function assertValidTransition(from, to) {
  if (from === to) {
    throw new AppError(409, `Incident is already ${from}`);
  }

  const allowed = ALLOWED_TRANSITIONS[from] || [];
  if (!allowed.includes(to)) {
    throw new AppError(
      409,
      `Cannot change status from ${from} to ${to}. Allowed from ${from}: ${allowed.join(', ') || 'none'}`
    );
  }
}

module.exports = { assertValidTransition, ALLOWED_TRANSITIONS };
