import { EUserRole } from '@prisma/client';
import express from 'express';
import multer from 'multer';
import auth from '../../middlewares/auth';
import { uploadDoc } from '../../middlewares/uploadImage';
import {
  uploadDocumentFile,
  uploadImageFile,
} from '../../modules/fileUpload/fileUpload.controller';
const upload = multer({ dest: 'temp/' }); // Temporary storage

const router = express.Router();

// Upload Image
router.post(
  '/upload-image',
  auth(
    EUserRole.ADMIN,
    EUserRole.USER,
  ),
  upload.single('image'),
  uploadImageFile,
);

// Upload Document (Doc, PDF)
router.post('/upload-doc', uploadDoc.single('document'), uploadDocumentFile);

export const fileUploadRoutes = router;
