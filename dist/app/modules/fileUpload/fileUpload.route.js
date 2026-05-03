"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileUploadRoutes = void 0;
const client_1 = require("@prisma/client");
const express_1 = __importDefault(require("express"));
const multer_1 = __importDefault(require("multer"));
const auth_1 = __importDefault(require("../../middlewares/auth"));
const uploadImage_1 = require("../../middlewares/uploadImage");
const fileUpload_controller_1 = require("../../modules/fileUpload/fileUpload.controller");
const upload = (0, multer_1.default)({ dest: 'temp/' }); // Temporary storage
const router = express_1.default.Router();
// Upload Image
router.post('/upload-image', (0, auth_1.default)(client_1.EUserRole.ADMIN, client_1.EUserRole.USER), upload.single('image'), fileUpload_controller_1.uploadImageFile);
// Upload Document (Doc, PDF)
router.post('/upload-doc', uploadImage_1.uploadDoc.single('document'), fileUpload_controller_1.uploadDocumentFile);
exports.fileUploadRoutes = router;
