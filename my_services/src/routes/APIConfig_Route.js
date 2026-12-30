import express from 'express'
import { asyncHandler } from '../utils/asyncHandler.js';
import { createAPI, getById } from '../controller/configController.js';
import sendResponse from '../utils/sendResponse.js';
import API_ConfigValidation from '../middlewares/validations/API_ConfigValidation.js';

const router = express.Router();
router.get('/api/:id',API_ConfigValidation.getAPI,asyncHandler(async (req, res)=>{
    const response = await getById(req.verified.id)
    return sendResponse(res,{data: response});
}))
export default router