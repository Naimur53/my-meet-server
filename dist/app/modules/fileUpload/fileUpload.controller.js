"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadDocumentFile = exports.uploadImageFile = void 0;
const axios_1 = __importDefault(require("axios"));
const form_data_1 = __importDefault(require("form-data"));
const fs_1 = __importDefault(require("fs"));
const http_status_1 = __importDefault(require("http-status"));
const config_1 = __importDefault(require("../../../config"));
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
exports.uploadImageFile = (0, catchAsync_1.default)((req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    if (!req.file) {
        throw new ApiError_1.default(http_status_1.default.BAD_REQUEST, 'No image found!');
    }
    const form = new form_data_1.default();
    form.append('image', fs_1.default.createReadStream(req.file.path), {
        filename: req.file.originalname,
        contentType: req.file.mimetype, // important!
    });
    // Copy query parameters
    const query = new URLSearchParams(req.query).toString();
    const { data } = yield axios_1.default.post(`${config_1.default.mediaServerUrl}?${query}`, form, {
        headers: Object.assign({}, form.getHeaders()),
    });
    // Delete temp file
    fs_1.default.unlink(req.file.path, () => null);
    const user = req.user;
    const id = user.userId;
    (0, sendResponse_1.default)(res, {
        statusCode: data.statusCode,
        success: data.success,
        message: data.message,
        data: data.data,
    });
    //  res.status(httpStatus.OK).json(data);
}));
const uploadDocumentFile = (req, res, next) => {
    if (!req.file) {
        throw new ApiError_1.default(http_status_1.default.BAD_REQUEST, 'No document found');
    }
    const fileUrl = `${req.protocol}://${req.get('host')}/uploadedFiles/bookFile/${req.file.filename}`;
    res
        .status(http_status_1.default.OK)
        .json({ message: 'Document uploaded successfully!', fileUrl });
};
exports.uploadDocumentFile = uploadDocumentFile;
