import express from "express";
import verifyToken, { verifyAdmin } from "../middlewares/verifyToken.js";
import API_ConfigValidation from "../middlewares/validations/API_ConfigValidation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import sendResponse from "../utils/sendResponse.js";
import {
    createAPI,
    deleteAPIPairById,
    getAPIPairById,
    listAPIsWithFilters,
    updateAPIPairById,
    updateAPIStatusById
} from "../controller/configController.js";
import {
    changeUserRole,
    changeUserStatus,
    deleteSharedConfig,
    getPlatformStats,
    listSharedConfigs,
    listUsers
} from "../controller/adminController.js";

const router = express.Router();
router.use(verifyToken, verifyAdmin);

// Global API moderation
router.get("/apis", asyncHandler(async (req, res) => {
    const data = await listAPIsWithFilters(req.query, null);
    return sendResponse(res, { statusCode: 200, success: true, message: "All APIs fetched successfully", data });
}));

router.get("/apis/:id", API_ConfigValidation.getAPI, asyncHandler(async (req, res) => {
    const data = await getAPIPairById(req.verified.id, req.user, false);
    return sendResponse(res, { statusCode: 200, success: true, message: "API fetched successfully", data });
}));

router.post("/apis", API_ConfigValidation.createAPI_Config, asyncHandler(async (req, res) => {
    const data = await createAPI(req.verified.config, req.verified.details, req.user);
    return sendResponse(res, { statusCode: 201, success: true, message: "API created successfully", data });
}));

router.put("/apis/:id", API_ConfigValidation.updateAPI_Config, asyncHandler(async (req, res) => {
    const data = await updateAPIPairById(req.verified.id, req.verified, req.user, false);
    return sendResponse(res, { statusCode: 200, success: true, message: "API updated successfully", data });
}));

router.patch("/apis/:id/status", API_ConfigValidation.updateAPIStatus, asyncHandler(async (req, res) => {
    const data = await updateAPIStatusById(req.verified.id, req.verified.status);
    return sendResponse(res, { statusCode: 200, success: true, message: "API status updated successfully", data });
}));

router.delete("/apis/:id", API_ConfigValidation.getAPI, asyncHandler(async (req, res) => {
    const data = await deleteAPIPairById(req.verified.id, req.user, false);
    return sendResponse(res, { statusCode: 200, success: true, message: "API deleted successfully", data });
}));

// User & Role Management
router.get("/users", asyncHandler(async (req, res) => {
    const data = await listUsers(req.query);
    return sendResponse(res, { statusCode: 200, success: true, message: "Users fetched successfully", data });
}));

router.patch("/users/:id/role", API_ConfigValidation.updateUserRole, asyncHandler(async (req, res) => {
    const data = await changeUserRole(req.params.id, req.verified.role, req.user.userId);
    return sendResponse(res, { statusCode: 200, success: true, message: "User role updated successfully", data });
}));

router.patch("/users/:id/status", API_ConfigValidation.updateUserStatus, asyncHandler(async (req, res) => {
    const data = await changeUserStatus(req.params.id, req.verified, req.user.userId);
    return sendResponse(res, { statusCode: 200, success: true, message: "User status updated successfully", data });
}));

// Platform Telemetry
router.get("/stats", asyncHandler(async (req, res) => {
    const data = await getPlatformStats();
    return sendResponse(res, { statusCode: 200, success: true, message: "Platform stats fetched successfully", data });
}));

// Shared Config Moderation
router.get("/shares", asyncHandler(async (req, res) => {
    const data = await listSharedConfigs(req.query);
    return sendResponse(res, { statusCode: 200, success: true, message: "Shared configs fetched successfully", data });
}));

router.delete("/shares/:id", asyncHandler(async (req, res) => {
    const data = await deleteSharedConfig(req.params.id);
    return sendResponse(res, { statusCode: 200, success: true, message: "Shared config deleted successfully", data });
}));

export default router;
