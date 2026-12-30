import { asyncHandler } from "../utils/asyncHandler.js";
import { putSharedData,
    getSharedDataUser,
    consumeData,
    getUsernamesWithPrefix
 } from "../services/shareing.js";
import { z } from "zod";
import sendResponse from "../utils/sendResponse.js";

const ApiConfigSchema = z.object({
  url: z.url(),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),

  headers: z.array(z.object({key:z.string().min(1), value:z.string().optional()})).default([]),

  query: z.array(z.object({key:z.string(), value:z.string()})).default([]),

  path: z.record(z.string(), z.string()).default({}),

  body: z.unknown().optional(),
}).strip();
export const shareData = asyncHandler(async(req,res)=>{
    const { recievers, config, message } = req.body;
    const {userId} = req.user
    const sanitizedData = ApiConfigSchema.safeParse(config);
    if (!sanitizedData.success) {
        return sendResponse(res, {
            statusCode: 400,
            success: false,
            message: "Invalid configuration format",
            data: { details: sanitizedData.error.errors }
        });
    }
    
    if (!Array.isArray(recievers) || recievers.length === 0) {
        return sendResponse(res, { statusCode: 400, success: false, message: "At least one receiver is required" });
    }

    const response = await putSharedData({data:sanitizedData.data,sender:userId,recievers,message})
    
    if (!response.success) {
        return sendResponse(res, {
            statusCode: 500,
            success: false,
            message: response.message || "Failed to share configuration",
            data: response.data ?? response
        });
    }
    
    return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: response.message || "Configuration shared successfully",
        data: response.data ?? response
    });
})

export const getSharedDataRecipients = asyncHandler(async(req,res)=>{
    const {sharedDataId} = req.params;
    const usernames = await getSharedDataUser(sharedDataId);
    return sendResponse(res, { statusCode: 200, success: true, message: "Recipients fetched successfully", data: usernames });
})

export const consumeSharedConfig = asyncHandler(async(req,res)=>{
    const {userId} = req.user;
    const {sharedDataId} = req.params;
    
    if(!sharedDataId) {
        return sendResponse(res, { statusCode: 400, success: false, message: "Shared Data ID is required" });
    }

    const response = await consumeData({userId, sharedDataId});
    return sendResponse(res, { statusCode: 200, success: true, message: "Shared configuration consumed", data: response });
})

export const searchUsernames = asyncHandler(async(req,res)=>{
    const { value } = req.params
    if(!(value.length>=2))
    {
        return sendResponse(res, { statusCode: 400, success: false, message: "Search value must be at least 3 characters long" });
    }
    const usernames = await getUsernamesWithPrefix({pre:value});
    
    return sendResponse(res, { statusCode: 200, success: true, message: "Usernames fetched successfully", data: usernames });
})