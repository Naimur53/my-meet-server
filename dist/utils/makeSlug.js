"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const makeSlug = (text) => {
    return text
        .replace(/[^a-zA-Z0-9]/g, ' ')
        .replace(/\s+/g, '-')
        .trim()
        .toLowerCase()
        .replace(/-+$/g, '');
};
exports.default = makeSlug;
