import prisma from "../lib/prisma.js";
import sendResponse from "../utils/sendResponse.js";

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
        return sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "User fetched successfully",
            data: {
                username: user.username,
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
