import jwt from 'jsonwebtoken';
import prisma from '../lib/prisma.js';
import { getCookieOptions } from '../utils/cookieOptions.js';
import crypto from 'crypto'
import { genAccessToken, genRefreshToken, genSignUpSessionToken } from '../utils/tokenUtils.js';
import sendResponse from '../utils/sendResponse.js';

function clearAuthCookies(res) 
{
    res.clearCookie('access_token', getCookieOptions());
    res.clearCookie('refresh_token', getCookieOptions());
}

export async function refreshSession(req, res) 
{
    try {
        const refreshToken = req.cookies?.refresh_token;
        if (!refreshToken) {
            clearAuthCookies(res);
            return sendResponse(res, { statusCode: 401, success: false, message: "Refresh Token Missing" });
        }

        const hashedIncomingToken = crypto.createHash('sha256').update(refreshToken).digest('hex')

        const decoded = jwt.verify(refreshToken, process.env.REFRESH_SECRET_KEY);
        
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId }
        });
        
        if (!user || user.hashedRefreshToken !== hashedIncomingToken) {
            clearAuthCookies(res);
            return sendResponse(res, { statusCode: 403, success: false, message: "User session node untethered" });
        }
        if (user.isBanned) {
            clearAuthCookies(res);
            return sendResponse(res, { statusCode: 403, success: false, message: "AUTH_ERROR: ACCOUNT_BANNED" });
        }
        genAccessToken({userId:user.id, username:user.username,role:user.role ?? "user"}, res)
        return sendResponse(res, { statusCode: 200, success: true, message: "SESSION_ACCESS_RENEWED" });
    } catch (error) {
        clearAuthCookies(res);
        console.error("Refresh sequence aborted:", error.message);
        return sendResponse(res, { statusCode: 403, success: false, message: "Refresh token expired or invalid" });
    }
}
export async function logoutSession(req, res) 
{
    const refreshToken = req.cookies?.refresh_token
    if (!refreshToken) {
        clearAuthCookies(res);
        return sendResponse(res, { statusCode: 200, success: true, message: "SESSION_TERMINATED: GOODBYE_OPERATOR" });
    }
    
    try {   
        const decoded = jwt.verify(refreshToken,process.env.REFRESH_SECRET_KEY);
        if(!(decoded && decoded.type === 'refresh'))
        {
            return sendResponse(res,{statusCode:403,message:"Invalid type"})
        }
        if(decoded.userId)
        {
            await prisma.user.update({
                where:{
                    id: decoded.userId
                },
                data:{
                    hashedRefreshToken: null
                }
            })
        }

    } catch (error) {
        console.error("Logout error:", error);
        return sendResponse(res,{ statusCode:500,message: "INTERNAL_SERVER_ERROR" });
    }
    clearAuthCookies(res);
    console.log(`[AUTH LOGOUT] | tokens cleared | ${new Date().toISOString()}`);
    return sendResponse(res, { statusCode: 200, success: true, message: "SESSION_TERMINATED: GOODBYE_OPERATOR" });
}

const frontendUrl = () => process.env.FRONTEND_URL || "http://localhost:5173";

function issueGoogleExchangeToken(userId) 
{
    return jwt.sign(
        { userId, purpose: "google_oauth_exchange" },
        process.env.SECRET_KEY,
        { expiresIn: "2m" }
    );
}

export const googleCallbackController = async (req, res) => {
    const target = req.query?.state === 'apidoot'? 'apidoot://auth': `${frontendUrl()}/auth`;
    try {
        const user = req.user;
        if (!user) {
            return res.redirect(`${target}?error=auth_failed`);
        }

        const token = issueGoogleExchangeToken(user.id);
        return res.redirect(`${target}?oauth_token=${encodeURIComponent(token)}`);
    } catch (error) {
        console.error("Google Auth Callback Error:", error);
        return res.redirect(`${target}?error=server_error`);
    }
};

export const googleExchangeController = async (req, res) => {
    try {
        const token = req.body?.token;
        if (!token) {
            return sendResponse(res, { statusCode: 400, success: false, message: "AUTH_ERROR: EXCHANGE_TOKEN_MISSING" });
        }

        const decoded = jwt.verify(token, process.env.SECRET_KEY);
        if (decoded.purpose !== "google_oauth_exchange" || !decoded.userId) {
            return sendResponse(res, { statusCode: 403, success: false, message: "AUTH_ERROR: INVALID_EXCHANGE_TOKEN" });
        }

        const user = await prisma.user.findUnique({
            where: { id: decoded.userId }
        });
        if (!user) {
            return sendResponse(res, { statusCode: 404, success: false, message: "AUTH_ERROR: USER_NOT_FOUND" });
        }
        if (user.isBanned) {
            return sendResponse(res, { statusCode: 403, success: false, message: "AUTH_ERROR: ACCOUNT_BANNED" });
        }

        if (!user.username) {
            genSignUpSessionToken({ userId: user.id, isVerified: true }, res);
            return sendResponse(res, {
                statusCode: 200,
                success: true,
                message: "ONBOARDING_REQUIRED",
                data: { needsOnboarding: true }
            });
        }

        genAccessToken({ userId: user.id, username: user.username, role: user.role ?? 'user' }, res);
        await genRefreshToken({ userId: user.id, username: user.username, role: user.role ?? 'user' }, res);
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "LOGIN_SUCCESSFUL",
            data: {
                needsOnboarding: false,
                user: { username: user.username, role: user.role ?? 'user' }
            }
        });
    } catch (error) {
        console.error("Google Auth Exchange Error:", error);
        return sendResponse(res, { statusCode: 403, success: false, message: "AUTH_ERROR: EXCHANGE_TOKEN_EXPIRED_OR_INVALID" });
    }
};

export const completeOnboarding = async (req, res) => {
    try {
        const { username } = req.body;
        
        const { userId } = req.user;

        const existingUser = await prisma.user.findUnique({
            where: { username }
        });

        if (existingUser) {
            return sendResponse(res, { statusCode: 409, success: false, message: "USERNAME_ALREADY_EXISTS", data: { field: "username" } });
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { username }
        });

        res.clearCookie('session_token', getCookieOptions());

        genAccessToken({ userId: updatedUser.id, username: updatedUser.username, role: updatedUser.role ?? "user" }, res);
        await genRefreshToken({ userId: updatedUser.id, username: updatedUser.username, role: updatedUser.role ?? "user" }, res);

        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "ONBOARDING_COMPLETE",
            data: { user: { id: updatedUser.id, username: updatedUser.username, role: updatedUser.role ?? "user" } }
        });

    } catch (error) {
        console.error("Onboarding Error:", error);
        return sendResponse(res, { statusCode: 500, success: false, message: "INTERNAL_SERVER_ERROR" });
    }
};
