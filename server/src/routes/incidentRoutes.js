const express = require('express');
const protect = require('../middleware/auth');
const authorize = require('../middleware/role');
const validate = require('../middleware/validate');
const AppError = require('../utils/AppError');
const {
  createIncidentSchema,
  updateIncidentSchema,
  changeStatusSchema,
  assignSchema,
  listQuerySchema,
} = require('../validators/incident');
const ctrl = require('../controllers/incidentController');

const router = express.Router();

// Every incident route needs a logged-in user
router.use(protect);

// Runs for every route with :id, so a malformed id gets a clear 400
router.param('id', (req, res, next, id) => {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    return next(new AppError(400, 'Invalid incident id'));
  }
  next();
});

router
  .route('/')
  .get(validate(listQuerySchema, 'query'), ctrl.listIncidents)
  .post(validate(createIncidentSchema), ctrl.createIncident);

router
  .route('/:id')
  .get(ctrl.getIncident)
  .patch(authorize('admin'), validate(updateIncidentSchema), ctrl.updateIncident)
  .delete(authorize('admin'), ctrl.deleteIncident);

// Engineers reach this too; the controller checks that they are the assignee
router.patch('/:id/status', validate(changeStatusSchema), ctrl.changeStatus);
router.patch('/:id/assign', authorize('admin'), validate(assignSchema), ctrl.assignIncident);

module.exports = router;
