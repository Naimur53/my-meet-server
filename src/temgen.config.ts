import auth from "./app/middlewares/auth";
import validateRequest from "./app/middlewares/validateRequest";
import { Temgen } from "./shared/Temgen";



export const AppTemgen = new Temgen({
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
    authMiddleware: auth,
    validateMiddleware: validateRequest,
});
