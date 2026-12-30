import OTP from '../models/OTP.js';
import prisma from '../lib/prisma.js';
import { SendOTP } from '../services/AuthLogic.js';
import { genSignUpSessionToken } from '../utils/tokenUtils.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import sendResponse from '../utils/sendResponse.js';

export const optController = asyncHandler(async (req,res)=>
{
  const { email, username } = req.body;
  if (!email) {
    return sendResponse(res, { statusCode: 400, success: false, message: "PROTOCOL_ERROR: EMAIL_NULL" });
  }
  if (!username) {
    return sendResponse(res, { statusCode: 400, success: false, message: "PROTOCOL_ERROR: USERNAME_NULL" });
  }
  const [hasUsername,hasEmail] = await Promise.all([
    prisma.user.findUnique({where:{username}}),
    prisma.user.findUnique({where:{email}})
  ])
  if (hasUsername) {
    return sendResponse(res, {
      statusCode: 409,
      success: false,
      message: "USERNAME_ALREADY_EXISTS",
      data: { field: "username" },
    });
  }
  
  if (hasEmail) {
    return sendResponse(res, {
      statusCode: 409,
      success: false,
      message: "EMAIL_ALREADY_EXISTS",
      data: { field: "email" },
    });
  }
  const existing = await OTP.findOne({email});
  if(existing && existing.createdAt > Date.now()- 5 * 60 * 1000 ) 
    return sendResponse(res, { statusCode: 429, success: false, message: "RATE_LIMIT: PLEASE_WAIT_BEFORE_REQUESTING_NEW_OTP" });

  await OTP.deleteMany({ email });
  const response = await SendOTP({ email });

  genSignUpSessionToken({ email, username,isVerified:false }, res);

  return sendResponse(res, {
    statusCode: 200,
    success: true,
    message: response.message,
  });
})

export const otpVerify = asyncHandler(async (req,res)=> 
{
  const { otp } = req.body;
  const {email,username} = req.user
  if (!otp) {
    return sendResponse(res, { statusCode: 400, success: false, message: "VALIDATION_ERROR: PARAMS_MISSING" });
  }

  const record = await OTP.findOne({email});

  if (!record) 
  {
    return sendResponse(res, { statusCode: 410, success: false, message: "ACCESS_DENIED: CHALLENGE_TOKEN_EXPIRED" });
  }

  if (record.otp !== String(otp)) 
  {
    return sendResponse(res, { statusCode: 400, success: false, message: "ACCESS_DENIED: TOKEN_MATCH_FAILED" });
  }
  await OTP.deleteOne({ _id: record._id });
  genSignUpSessionToken({ email, username,isVerified:true }, res);
  return sendResponse(res, { statusCode: 200, success: true, message: "IDENTITY_VERIFIED" });
})