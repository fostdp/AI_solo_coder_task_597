import { Router } from 'express';
import snapshotController from '../controllers/snapshotController.js';

const router = Router();

router.get('/', snapshotController.getAll.bind(snapshotController));
router.get('/:id', snapshotController.getById.bind(snapshotController));
router.post('/', snapshotController.create.bind(snapshotController));
router.delete('/:id', snapshotController.delete.bind(snapshotController));

export default router;
