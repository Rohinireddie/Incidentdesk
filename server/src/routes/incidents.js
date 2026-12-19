const router = require('express').Router();
const c = require('../controllers/incidents');
const requireAuth = require('../middleware/auth');
const { validate, validateObjectId } = require('../middleware/validate');
const v = require('../validators/incidents');

router.use(requireAuth);

router.get('/', validate(v.listQuery, 'query'), c.list);
router.post('/', validate(v.create), c.create);
router.get('/stats', c.stats); // must be declared before '/:id'

router.get('/:id', validateObjectId(), c.get);
router.patch('/:id', validateObjectId(), validate(v.update), c.update);
router.patch('/:id/status', validateObjectId(), validate(v.changeStatus), c.changeStatus);
router.post('/:id/notes', validateObjectId(), validate(v.addNote), c.addNote);
router.delete('/:id', validateObjectId(), c.remove);

module.exports = router;
