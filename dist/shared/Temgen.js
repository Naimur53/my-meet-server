"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Temgen = exports.TemgenRouter = void 0;
const zod_to_openapi_1 = require("@asteasolutions/zod-to-openapi");
const express_1 = require("express");
const zod_1 = require("zod");
// Extend Zod with OpenAPI features
(0, zod_to_openapi_1.extendZodWithOpenApi)(zod_1.z);
class TemgenRouter {
    constructor(config, registry, appConfig) {
        this.router = (0, express_1.Router)();
        this.basePath = config.basePath;
        this.tags = [config.basePath.replace('/', '').toUpperCase()];
        this.registry = registry;
        this.defaultResponses = appConfig.defaultResponses || {
            200: { description: 'Success' },
            400: { description: 'Bad Request' },
            401: { description: 'Unauthorized' },
        };
        this.authMiddleware = appConfig.authMiddleware;
        this.validateMiddleware = appConfig.validateMiddleware;
        this.baseSchema = config.schema;
        if (this.baseSchema) {
            // check is schema is a zod or any
            if (this.baseSchema instanceof zod_1.ZodObject) {
                this.registry.register(config.schemaName || this.tags[0], this.baseSchema);
            }
        }
    }
    registerRoute(config, method, controller) {
        let inputValidation = config.inputValidation;
        const handlers = [];
        if (config.auth && config.auth.length > 0) {
            if (this.authMiddleware) {
                handlers.push(this.authMiddleware(...config.auth));
            }
            else {
                console.warn('Temgen: Auth roles provided but no authMiddleware configured.');
            }
        }
        if (inputValidation) {
            if (this.validateMiddleware) {
                handlers.push(this.validateMiddleware(inputValidation));
            }
            else {
                console.warn('Temgen: Input validation schema provided but no validateMiddleware configured.');
            }
        }
        if (config.middlewares) {
            handlers.push(...config.middlewares);
        }
        handlers.push(controller);
        this.router[method](config.path, ...handlers);
        const openApiPath = `${this.basePath}${config.path}`.replace(/:([a-zA-Z0-9_]+)/g, '{$1}');
        let openApiParams = [];
        const pathParams = openApiPath.match(/{([^}]+)}/g);
        if (pathParams) {
            openApiParams = pathParams.map(param => {
                const paramName = param.replace(/[{}]/g, '');
                return {
                    name: paramName,
                    in: 'path',
                    required: true,
                    schema: { type: 'string' },
                };
            });
        }
        const responses = Object.assign({}, this.defaultResponses);
        if (config.responses) {
            Object.entries(config.responses).forEach(([status, value]) => {
                let description = 'Response';
                let schema;
                if (typeof value === 'string') {
                    description = value;
                }
                else if ('description' in value && !('parse' in value)) {
                    // It is the object format { description?, schema? }
                    // We check !('parse' in value) to distinguish from ZodObject which also has generic properties but definitely has 'parse'
                    const configObj = value;
                    if (configObj.description)
                        description = configObj.description;
                    if (configObj.schema)
                        schema = configObj.schema;
                }
                else {
                    // It's a Zod Schema directly
                    schema = value;
                    if (schema.description)
                        description = schema.description;
                }
                if (schema) {
                    // const sanitizedPath = config.path.replace(/[^a-zA-Z0-9]/g, '_');
                    // const sanitizedBase = this.basePath.replace(/[^a-zA-Z0-9]/g, '_');
                    // const schemaName = `${method.toUpperCase()}${sanitizedBase}${sanitizedPath}_${status}_Response`.replace(/_+/g, '_');
                    // const registeredResponse = this.registry.register(schemaName, schema);
                    // responses[status] = {
                    //     description: description,
                    //     content: { 'application/json': { schema: registeredResponse } },
                    // };
                }
                else {
                    responses[status] = { description: description };
                }
            });
        }
        const docConfig = {
            method: method,
            path: openApiPath,
            summary: config.summary || config.description || 'No summary',
            description: config.description,
            tags: config.tags || this.tags,
            parameters: openApiParams,
            responses: responses,
        };
        if (config.auth && config.auth.length > 0) {
            docConfig.security = [{ bearerAuth: [] }];
            const principalRole = config.auth[0].toUpperCase().replace(/[^A-Z0-9_]/g, '_');
            // Add explicit header parameter for Postman variable support
            openApiParams.push({
                name: 'Authorization',
                in: 'header',
                required: true,
                schema: {
                    type: 'string',
                    default: `Bearer {{${principalRole}_TOKEN}}`,
                },
                description: `Bearer token for roles: ${config.auth.join(', ')}`,
            });
            // Append Auth details to description
            const roleInfo = `\n\n**Authentication Required**\n- **Roles**: ${config.auth.join(', ')}\n- **Header**: \`Authorization: Bearer {{${principalRole}_TOKEN}}\``;
            docConfig.description = (docConfig.description || '') + roleInfo;
        }
        if (inputValidation) {
            const sanitizedPath = config.path.replace(/[^a-zA-Z0-9]/g, '_');
            const sanitizedBase = this.basePath.replace(/[^a-zA-Z0-9]/g, '_');
            const schemaName = `${method.toUpperCase()}${sanitizedBase}${sanitizedPath}_Body`.replace(/_+/g, '_');
            // @ts-ignore
            const shape = inputValidation.shape;
            if (shape && shape.body) {
                // const registeredBody = this.registry.register(schemaName, shape.body);
                docConfig.request = {
                    body: { content: { 'application/json': { schema: shape.body } } }
                };
            }
            else if (['post', 'put', 'patch'].includes(method)) {
                // const registeredBody = this.registry.register(schemaName, inputValidation);
                docConfig.request = {
                    body: { content: { 'application/json': { schema: shape } } }
                };
            }
            if (shape && shape.query) {
                // const registeredQuery = this.registry.register(`${schemaName}_Query`, shape.query);
                docConfig.request = Object.assign(Object.assign({}, docConfig.request), { query: shape.query });
            }
            if (shape && shape.params) {
                // const registeredParams = this.registry.register(`${schemaName}_Params`, shape.params);
                docConfig.request = Object.assign(Object.assign({}, docConfig.request), { params: shape.params });
            }
        }
        this.registry.registerPath(docConfig);
    }
    get(config, controller, ...middlewares) {
        this.registerRoute(Object.assign(Object.assign({}, config), { middlewares: [...(config.middlewares || []), ...middlewares] }), 'get', controller);
    }
    post(config, controller, ...middlewares) {
        this.registerRoute(Object.assign(Object.assign({}, config), { middlewares: [...(config.middlewares || []), ...middlewares] }), 'post', controller);
    }
    patch(config, controller, ...middlewares) {
        this.registerRoute(Object.assign(Object.assign({}, config), { middlewares: [...(config.middlewares || []), ...middlewares] }), 'patch', controller);
    }
    put(config, controller, ...middlewares) {
        this.registerRoute(Object.assign(Object.assign({}, config), { middlewares: [...(config.middlewares || []), ...middlewares] }), 'put', controller);
    }
    delete(config, controller, ...middlewares) {
        this.registerRoute(Object.assign(Object.assign({}, config), { middlewares: [...(config.middlewares || []), ...middlewares] }), 'delete', controller);
    }
}
exports.TemgenRouter = TemgenRouter;
class Temgen {
    constructor(config) {
        this.tagDefinitions = [];
        this.config = config;
        this.registry = new zod_to_openapi_1.OpenAPIRegistry();
        // Register Security Scheme globally
        this.registry.registerComponent('securitySchemes', 'bearerAuth', {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
        });
    }
    router(config) {
        const tagName = config.basePath.replace(/\//g, '').toUpperCase();
        // Only add if not already present
        if (!this.tagDefinitions.find(t => t.name === tagName)) {
            this.tagDefinitions.push({
                name: tagName,
                description: config.description,
            });
        }
        return new TemgenRouter(config, this.registry, this.config);
    }
    generateOpenAPIDocs() {
        const generator = new zod_to_openapi_1.OpenApiGeneratorV3(this.registry.definitions);
        return generator.generateDocument({
            openapi: this.config.openapi,
            info: this.config.info,
            servers: this.config.servers,
            tags: this.tagDefinitions,
        });
    }
}
exports.Temgen = Temgen;
