import bcrypt from "bcryptjs";
import { genAccessToken, genRefreshToken } from "../utils/tokenUtils.js";
import { z } from 'zod';
import { getCookieOptions } from "../utils/cookieOptions.js";
import { createUser } from "../services/AuthLogic.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import sendResponse from "../utils/sendResponse.js";

const registerSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(30),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters")
});

export const register = asyncHandler(async (req, res) => {
  const {password } = req.body;
  const {username, email} = req.user;
  const validationResult = registerSchema.safeParse({email,username,password});
  if (!validationResult.success) {
    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message: "VALIDATION_ERROR: PAYLOAD_INVALID",
      data: { details: validationResult.error.issues }
    });
  }

  try 
  {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await createUser({
        username,
        email,
        password: hashedPassword,
        isVerified:true
      })
    res.clearCookie("session_token", getCookieOptions());
    const role = newUser.role ?? "user";
    genAccessToken({userId:newUser.id,username:newUser.username,role}, res)
    await genRefreshToken({userId:newUser.id,username:newUser.username,role}, res)
    return sendResponse(res, {
      statusCode: 201,
      success: true,
      message: "USER_REGISTERED_SUCCESSFULLY",
      data: { user: { username, role } },
    });

  } catch (error) {
    console.log(error)
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "SERVER_ERROR: REGISTRATION_FAILED",
      data: { details: error.message }
    });
  }
})