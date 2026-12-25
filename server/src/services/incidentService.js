const AppError = require('../utils/AppError');

/**
 * Status transition rules for incidents.
 *
 * TODO: implement this check (planned with Code0; see the status table in the plan).
 *
 * Contract used by incidentController.changeStatus:
 *   - from, to: one of 'open' | 'investigating' | 'resolved'
 *   - Return normally when the change from `from` to `to` is allowed.
 *   - Throw new AppError(409, '<clear message>') when it is not allowed,
 *     including when `to` is the same as `from`.
 *
 * Who may change the status (admin or the assigned engineer) is already checked in
 * the controller before this function runs, and resolvedAt and the timeline are
 * updated there after it passes. This function only decides whether the move is valid.
 */
// eslint-disable-next-line no-unused-vars
function assertValidTransition(from, to) {
  throw new AppError(501, 'Status transition rules are not implemented yet');
}

module.exports = { assertValidTransition };
