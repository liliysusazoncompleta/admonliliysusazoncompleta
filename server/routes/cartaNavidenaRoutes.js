import { Router } from 'express';
import multer from 'multer';
import { verifyToken, requireRole } from '../middleware/authMiddleware.js';
import { getPlantilla, savePlantilla } from '../controllers/cartaNavidenaController.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (['image/jpeg', 'image/png'].includes(file.mimetype)) callback(null, true);
    else callback(new Error('La plantilla debe ser una imagen JPG o PNG.'));
  },
});

router.use(verifyToken);
router.get('/plantilla', requireRole('admin', 'vendedor'), getPlantilla);
router.put('/plantilla', requireRole('admin'), upload.single('fondo'), savePlantilla);

export default router;