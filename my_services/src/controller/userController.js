import prisma from "../lib/prisma.js";
import sendResponse from "../utils/sendResponse.js";
import { genAccessToken, genRefreshToken } from "../utils/tokenUtils.js";

export async function getMe(req, res) {
    try {
        const { userId } = req.user;
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include:{
                sharedDataOwned:{
                    select:{
                        id:true
                    }
                }
            }
        });

        if (!user) {
            return sendResponse(res, { statusCode: 404, success: false, message: "User not found" });
        }
        if (user.isBanned) {
            return sendResponse(res, { statusCode: 403, success: false, message: "Account is banned" });
        }
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "User fetched successfully",
            data: {
                username: user.username,
                role: user.role ?? "user",
                isBanned: user.isBanned,
                sharedDataId: user.sharedDataOwned[0]?.id ?? null
            }
        });
    } catch (error) {
        return sendResponse(res, { statusCode: 500, success: false, message: "Invalid session" });
    }
}

export async function getUserProfile(req, res) {
    try {
        const { userId } = req.user;
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return sendResponse(res, { statusCode: 404, success: false, message: "User not found" });
        }
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Profile fetched successfully",
            data: {
                profile: {
                    username: user.username,
                    email: user.email,
                    role: user.role ?? "user",
                    isBanned: user.isBanned,
                    createdAt: user.createdAt,
                    isVerified: user.isVerified,
                    savedAPI: user.savedAPI,
                    stats: user.stats
                }
            }
        });
    } catch (error) {
        return sendResponse(res, { statusCode: 500, success: false, message: "Internal server error" });
    }
}

export async function becomeDev(req, res) {
    try {
        const { userId } = req.user;
        const user = await prisma.user.findUnique({ where: { id: userId } });

        if (!user) {
            return sendResponse(res, { statusCode: 404, success: false, message: "User not found" });
        }
        if (user.isBanned) {
            return sendResponse(res, { statusCode: 403, success: false, message: "Account is banned" });
        }
        if (user.role === "admin" || user.role === "dev") {
            return sendResponse(res, {
                statusCode: 200,
                success: true,
                message: "DEV_ROLE_GRANTED",
                data: { role: user.role }
            });
        }

        const updatedUser = await prisma.user.update({
            where: { id: userId },
            data: { role: "dev" }
        });

        genAccessToken({ userId: updatedUser.id, username: updatedUser.username, role: updatedUser.role }, res);
        await genRefreshToken({ userId: updatedUser.id, username: updatedUser.username, role: updatedUser.role }, res);

        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "DEV_ROLE_GRANTED",
            data: { role: updatedUser.role }
        });
    } catch (error) {
        return sendResponse(res, { statusCode: 500, success: false, message: "Internal server error" });
    }
}
