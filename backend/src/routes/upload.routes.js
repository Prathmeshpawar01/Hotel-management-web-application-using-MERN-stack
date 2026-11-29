import { Router } from 'express';
import { uploadImage } from '../controllers/upload.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { handleImageUpload } from '../middleware/upload.js';

const router = Router();

router.post('/', authenticate, authorize('admin'), handleImageUpload, uploadImage);

export default router;
