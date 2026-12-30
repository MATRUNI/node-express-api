import express from 'express'
import { createNewApi, deleteApiByID, getAPIs } from '../services/APILogic.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { writeLock } from '../middlewares/writeLock.js';
import optionalAuth from '../middlewares/optionalAuth.js';
import sendResponse from '../utils/sendResponse.js';

let router=express.Router();

router.get("/",optionalAuth,asyncHandler(async (req,res)=>{
    let data=await getAPIs(req.user);
    return sendResponse(res, { statusCode: 200, success: true, message: "APIs fetched successfully", data });
}))

router.post('/',writeLock,asyncHandler(async (req,res)=>{
    let apiInstance=req.body
    let data=await createNewApi(apiInstance)
    return sendResponse(res, { statusCode: 201, success: true, message: "API created successfully", data });
}))
router.delete('/:id',writeLock,asyncHandler(async (req,res)=>{
    let {id}=req.params
    let data=await deleteApiByID(id)
    return sendResponse(res, { statusCode: 200, success: true, message: "API deleted successfully", data });
}))
export default router