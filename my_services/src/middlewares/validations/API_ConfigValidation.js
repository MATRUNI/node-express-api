import mongoose from "mongoose"
import {z} from "zod"


const ObjectIdSchema = z.string().refine(
    (id) => mongoose.Types.ObjectId.isValid(id),
    { message: "Invalid MongoDB ObjectId" }
);

const handleValidationError = (error, next) => {
    return next(new AppError(
        "Validation failed",
        400,
        error.issues
    ));
};

const API_ConfigValidation = {
    getAPI: (req,res,next) => {
        const data = ObjectIdSchema.safeParse(req.params.id);
        if (!data.success) 
        {
            return handleValidationError(data.error,next);
        }
        req.verified = {id:data.data};
        next();
    },

    createAPI_Config: (req,res,next)=>{
        const {config,details} = req.body;

        const apiConfigSchema = z.object({
            title: z.string()
                .trim()
                .min(2, "Title is required"),

            baseUrl: z.string()
                .trim()
                .min(15, "Base URL is required"),

            endpoints: z.array(z.unknown())
                .min(1, "At least one endpoint is required")
        })
        const apiR = apiConfigSchema.safeParse(config);
        if(!apiR.success)
        {
            return handleValidationError(apiR.error,next);
        }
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
                .default(false)
        });
        const d = APISchema.safeParse(details);
        if(!d.success) return handleValidationError(d.error,next);
        req.verified = {config:apiR.data,details:d.data}
        next();
    }
};

export default API_ConfigValidation;