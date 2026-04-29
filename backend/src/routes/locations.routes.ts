import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { getAllLocations, createLocation, updateLocation } from '../controllers/location.controller';

const router = Router();

router.use(requireAuth);

router.get('/', getAllLocations);
router.post('/', requireRole('admin'), createLocation);
router.put('/:id', requireRole('admin'), updateLocation);

export default router;