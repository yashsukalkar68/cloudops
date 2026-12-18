const express = require('express');
const { body, param, query } = require('express-validator');
const controller = require('../controllers/incidentController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');
const { CATEGORIES, PRIORITIES, STATUSES } = require('../utils/constants');

const router = express.Router();
router.use(protect); // every incident route requires login

const idRule = param('id').isMongoId().withMessage('Invalid incident ID');

const createRules = [
  body('title').trim().notEmpty().withMessage('Title is required')
    .isLength({ max: 120 }).withMessage('Title cannot exceed 120 characters'),
  body('description').trim().notEmpty().withMessage('Description is required')
    .isLength({ max: 2000 }).withMessage('Description cannot exceed 2000 characters'),
  body('category').isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('priority').optional().isIn(PRIORITIES).withMessage(`Priority must be one of: ${PRIORITIES.join(', ')}`),
];

const listRules = [
  query('status').optional({ values: 'falsy' }).isIn(STATUSES).withMessage('Invalid status filter'),
  query('priority').optional({ values: 'falsy' }).isIn(PRIORITIES).withMessage('Invalid priority filter'),
  query('category').optional({ values: 'falsy' }).isIn(CATEGORIES).withMessage('Invalid category filter'),
];

const commentRules = [
  body('text').trim().notEmpty().withMessage('Comment text is required')
    .isLength({ max: 1000 }).withMessage('Comment cannot exceed 1000 characters'),
  body('type').optional().isIn(['comment', 'investigation', 'resolution']).withMessage('Invalid note type'),
];

router.post('/', authorizeRoles('employee'), createRules, validate, controller.createIncident);
router.get('/', listRules, validate, controller.listIncidents);
router.get('/:id', idRule, validate, controller.getIncident);

router.patch('/:id/status', authorizeRoles('engineer', 'admin'), idRule,
  body('status').isIn(STATUSES).withMessage('Invalid status'), validate, controller.updateStatus);

router.patch('/:id/priority', authorizeRoles('admin'), idRule,
  body('priority').isIn(PRIORITIES).withMessage('Invalid priority'), validate, controller.updatePriority);

router.patch('/:id/assign', authorizeRoles('admin'), idRule,
  body('engineerId').isMongoId().withMessage('A valid engineerId is required'), validate, controller.assignIncident);

router.post('/:id/comments', idRule, commentRules, validate, controller.addComment);

router.delete('/:id', authorizeRoles('admin'), idRule, validate, controller.deleteIncident);

module.exports = router;
