import express from "express";
import verifyToken, { verifyDev } from "../middlewares/verifyToken.js";
import API_ConfigValidation from "../middlewares/validations/API_ConfigValidation.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import sendResponse from "../utils/sendResponse.js";
import {
    createAPI,
    deleteAPIPairById,
    getAPIPairById,
    listAPIsWithFilters,
    updateAPIPairById
} from "../controller/configController.js";

const router = express.Router();
router.use(verifyToken, verifyDev);

router.get("/apis", asyncHandler(async (req, res) => {
    const data = await listAPIsWithFilters(req.query, req.user);
    return sendResponse(res, { statusCode: 200, success: true, message: "Developer APIs fetched successfully", data });
}));

router.get("/apis/:id", API_ConfigValidation.getAPI, asyncHandler(async (req, res) => {
    const data = await getAPIPairById(req.verified.id, req.user, true);
    return sendResponse(res, { statusCode: 200, success: true, message: "API fetched successfully", data });
}));

router.post("/apis", API_ConfigValidation.createAPI_Config, asyncHandler(async (req, res) => {
    const data = await createAPI(req.verified.config, req.verified.details, req.user);
    return sendResponse(res, { statusCode: 201, success: true, message: "API created successfully", data });
}));

router.put("/apis/:id", API_ConfigValidation.updateAPI_Config, asyncHandler(async (req, res) => {
    const data = await updateAPIPairById(req.verified.id, req.verified, req.user, true);
    return sendResponse(res, { statusCode: 200, success: true, message: "API updated successfully", data });
}));

router.delete("/apis/:id", API_ConfigValidation.getAPI, asyncHandler(async (req, res) => {
    const data = await deleteAPIPairById(req.verified.id, req.user, true);
    return sendResponse(res, { statusCode: 200, success: true, message: "API deleted successfully", data });
}));

export default router;
