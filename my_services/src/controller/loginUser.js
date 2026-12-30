import bcrypt from "bcryptjs";
import prisma from "../lib/prisma.js";
import { genAccessToken, genRefreshToken } from "../utils/tokenUtils.js";
import { z } from "zod";
import sendResponse from "../utils/sendResponse.js";

const loginSchema = z.object({
    email: z.string().email("Invalid credentials"),
    password: z.string().min(1, "Invalid credentials")
});

export async function loginUser(req,res)
{
    const validationResult = loginSchema.safeParse(req.body);
    if (!validationResult.success) {
        return sendResponse(res, {
            statusCode: 400,
            success: false,
            message: "VALIDATION_ERROR: PAYLOAD_INVALID",
            data: { details: validationResult.error.issues }
        });
    }
    const {email,password} = validationResult.data;

    const user= await prisma.user.findUnique({
        where:{email}
    });
    if(!user)
    {
        return sendResponse(res, { statusCode: 401, success: false, message: "AUTH_ERROR: INVALID_CREDENTIALS" });
    }

    const verifyPassword= await bcrypt.compare(password, user.password);

    if(!verifyPassword)
    {
        return sendResponse(res, { statusCode: 401, success: false, message: "AUTH_ERROR: INVALID_CREDENTIALS" });
    }
    if(user.isBanned)
    {
        return sendResponse(res, { statusCode: 403, success: false, message: "AUTH_ERROR: ACCOUNT_BANNED" });
    }
    await prisma.user.update({
        where:{email},
        data:{
            lastLogin: new Date()
        }
    });
    const role = user.role ?? "user";
    genAccessToken({userId:user.id,username:user.username,role}, res)
    await genRefreshToken({userId:user.id,username:user.username,role}, res)
    return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "LOGIN_SUCCESSFUL",
        data: { user: { username: user.username, role } }
    });
}