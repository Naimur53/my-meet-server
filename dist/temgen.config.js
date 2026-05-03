"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppTemgen = void 0;
const auth_1 = __importDefault(require("./app/middlewares/auth"));
const validateRequest_1 = __importDefault(require("./app/middlewares/validateRequest"));
const Temgen_1 = require("./shared/Temgen");
exports.AppTemgen = new Temgen_1.Temgen({
    openapi: '3.0.0',
    info: {
        version: '1.0.0',
        title: 'SMK Inventory API',
        description: 'API Documentation for SMK Inventory Server',
    },
    servers: [{ url: '/api/v1' }],
    defaultResponses: {
        200: { description: 'Success' },
        400: { description: 'Bad Request' },
        401: { description: 'Unauthorized' },
    },
    authMiddleware: auth_1.default,
    validateMiddleware: validateRequest_1.default,
});
