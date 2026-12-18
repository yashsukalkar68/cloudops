const express = require('express');
const { body, param } = require('express-validator');
const { listUsers, listEngineers, updateRole } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validate');

const router = express.Router();
router.use(protect, authorizeRoles('admin'));

router.get('/', listUsers);
router.get('/engineers', listEngineers);
router.patch('/:id/role',
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('role').isIn(['employee', 'engineer', 'admin']).withMessage('Invalid role'),
  validate,
  updateRole
);

module.exports = router;
