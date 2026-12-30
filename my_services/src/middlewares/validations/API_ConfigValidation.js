import mongoose from "mongoose";
import { z } from "zod";
import AppErrors from "../../utils/AppErrors.js";

const ObjectIdSchema = z.string().refine(
    (id) => mongoose.Types.ObjectId.isValid(id),
    { message: "Invalid MongoDB ObjectId" }
);

const handleValidationError = (error, next) => {
    return next(new AppErrors(
        "Validation failed",
        400,
        error.issues
    ));
};

const apiConfigSchema = z.object({
    title: z.string()
        .trim()
        .min(2, "Title is required"),

    baseUrl: z.string()
        .trim()
        .min(15, "Base URL is required"),

    endpoints: z.array(z.unknown())
        .min(1, "At least one endpoint is required")
});

const APISchema = z.object({
    developer: z.string()
        .max(30, "Name can't exceed 30 characters")
        .nullable()
        .default(null),

    name: z.string()
        .trim()
        .min(1, "API name is required")
        .max(30, "Name can't exceed 30 characters"),

    description: z.string()
        .min(20, "Description should be at least 20 characters")
        .max(100, "Description should not exceed 100 characters"),

    endpoint: z.string()
        .trim()
        .toLowerCase()
        .min(1, "Endpoint is required"),

    method: z.enum(["GET", "POST", "PUT", "DELETE"])
        .transform(value => value.toUpperCase()),

    category: z.string()
        .default("General"),

    responseType: z.enum(["JSON", "XML", "HTML", "TEXT"])
        .default("JSON"),

    priority: z.number()
        .default(0),

    hasConfig: z.boolean()
        .default(false),

    status: z.enum(["draft", "pending", "published", "rejected"])
        .optional()
});

const API_ConfigValidation = {
    getAPI: (req, res, next) => {
        const data = ObjectIdSchema.safeParse(req.params.id);
        if (!data.success) {
            return handleValidationError(data.error, next);
        }
        req.verified = { id: data.data };
        next();
    },

    createAPI_Config: (req, res, next) => {
        const { config, details } = req.body;

        const apiR = apiConfigSchema.safeParse(config);
        if (!apiR.success) {
            return handleValidationError(apiR.error, next);
        }
        const d = APISchema.safeParse(details);
        if (!d.success) return handleValidationError(d.error, next);
        req.verified = { config: apiR.data, details: d.data };
        next();
    },

    updateAPI_Config: (req, res, next) => {
        const idResult = ObjectIdSchema.safeParse(req.params.id);
        if (!idResult.success) {
            return handleValidationError(idResult.error, next);
        }

        const { config, details } = req.body;
        const verified = { id: idResult.data };

        if (config !== undefined) {
            const apiR = apiConfigSchema.partial().safeParse(config);
            if (!apiR.success) return handleValidationError(apiR.error, next);
            verified.config = apiR.data;
        }
        if (details !== undefined) {
            const d = APISchema.partial().safeParse(details);
            if (!d.success) return handleValidationError(d.error, next);
            verified.details = d.data;
        }

        if (!verified.config && !verified.details) {
            return next(new AppErrors("Provide config or details to update", 400));
        }

        req.verified = verified;
        next();
    },

    updateAPIStatus: (req, res, next) => {
        const idResult = ObjectIdSchema.safeParse(req.params.id);
        if (!idResult.success) {
            return handleValidationError(idResult.error, next);
        }
        const statusResult = z.object({
            status: z.enum(["draft", "pending", "published", "rejected"])
        }).safeParse(req.body);
        if (!statusResult.success) {
            return handleValidationError(statusResult.error, next);
        }
        req.verified = { id: idResult.data, status: statusResult.data.status };
        next();
    },

    updateUserRole: (req, res, next) => {
        const roleResult = z.object({
            role: z.enum(["user", "dev", "admin"])
        }).safeParse(req.body);
        if (!roleResult.success) {
            return handleValidationError(roleResult.error, next);
        }
        req.verified = { role: roleResult.data.role };
        next();
    },

    updateUserStatus: (req, res, next) => {
        const statusResult = z.object({
            isBanned: z.boolean().optional(),
            isVerified: z.boolean().optional()
        }).refine(
            (val) => val.isBanned !== undefined || val.isVerified !== undefined,
            { message: "Provide isBanned or isVerified" }
        ).safeParse(req.body);
        if (!statusResult.success) {
            return handleValidationError(statusResult.error, next);
        }
        req.verified = statusResult.data;
        next();
    }
};

export default API_ConfigValidation;