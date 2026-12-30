import mongoose from "mongoose";
import prisma from "../lib/prisma.js";
import API from "../models/API.js";
import APIConfig from "../models/API_Config.js";
import AppErrors from "../utils/AppErrors.js";

export async function listUsers({ search = "", role = "", isBanned = "", page = 1, limit = 20 }) {
    const where = {};

    if (search) {
        where.OR = [
            { username: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } }
        ];
    }

    if (role && ["user", "dev", "admin"].includes(role)) {
        where.role = role;
    }

    if (isBanned === "true" || isBanned === "false") {
        where.isBanned = isBanned === "true";
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
        prisma.user.findMany({
            where,
            skip,
            take: limitNum,
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                email: true,
                username: true,
                role: true,
                isBanned: true,
                isVerified: true,
                lastLogin: true,
                createdAt: true
            }
        }),
        prisma.user.count({ where })
    ]);

    return { items, total, page: pageNum, limit: limitNum };
}

export async function changeUserRole(targetUserId, role, actingAdminId) {
    if (targetUserId === actingAdminId && role !== "admin") {
        throw new AppErrors("Cannot demote your own admin account.", 400);
    }

    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing) {
        throw new AppErrors("User not found.", 404);
    }

    return await prisma.user.update({
        where: { id: targetUserId },
        data: { role },
        select: {
            id: true,
            email: true,
            username: true,
            role: true,
            isBanned: true,
            isVerified: true
        }
    });
}

export async function changeUserStatus(targetUserId, updates, actingAdminId) {
    if (targetUserId === actingAdminId && updates.isBanned === true) {
        throw new AppErrors("Cannot ban your own admin account.", 400);
    }

    const existing = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!existing) {
        throw new AppErrors("User not found.", 404);
    }

    const data = {};
    if (updates.isBanned !== undefined) {
        data.isBanned = updates.isBanned;
        if (updates.isBanned) {
            data.hashedRefreshToken = null;
        }
    }
    if (updates.isVerified !== undefined) {
        data.isVerified = updates.isVerified;
    }

    return await prisma.user.update({
        where: { id: targetUserId },
        data,
        select: {
            id: true,
            email: true,
            username: true,
            role: true,
            isBanned: true,
            isVerified: true
        }
    });
}

export async function getPlatformStats() {
    const [
        totalApis,
        publishedApis,
        pendingApis,
        missingConfigApis,
        endpointAgg,
        totalUsers,
        devUsers,
        adminUsers,
        bannedUsers,
        totalShares
    ] = await Promise.all([
        API.countDocuments({}),
        API.countDocuments({ $or: [{ status: "published" }, { status: { $exists: false } }] }),
        API.countDocuments({ status: "pending" }),
        API.countDocuments({ hasConfig: false }),
        APIConfig.aggregate([
            { $project: { count: { $size: { $ifNull: ["$endpoints", []] } } } },
            { $group: { _id: null, totalEndpoints: { $sum: "$count" } } }
        ]),
        prisma.user.count(),
        prisma.user.count({ where: { role: "dev" } }),
        prisma.user.count({ where: { role: "admin" } }),
        prisma.user.count({ where: { isBanned: true } }),
        prisma.sharedData.count()
    ]);

    return {
        apis: {
            total: totalApis,
            published: publishedApis,
            pending: pendingApis,
            missingConfig: missingConfigApis,
            totalEndpoints: endpointAgg[0]?.totalEndpoints ?? 0
        },
        users: {
            total: totalUsers,
            devs: devUsers,
            admins: adminUsers,
            banned: bannedUsers
        },
        shares: {
            total: totalShares
        },
        system: {
            dbStatus: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
            uptimeSeconds: Math.floor(process.uptime())
        }
    };
}

export async function listSharedConfigs({ page = 1, limit = 20 }) {
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
        prisma.sharedData.findMany({
            skip,
            take: limitNum,
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                ownerId: true,
                version: true,
                message: true,
                expiresAt: true,
                createdAt: true,
                owner: {
                    select: { username: true, email: true }
                },
                _count: {
                    select: { recipients: true }
                }
            }
        }),
        prisma.sharedData.count()
    ]);

    return { items, total, page: pageNum, limit: limitNum };
}

export async function deleteSharedConfig(id) {
    const existing = await prisma.sharedData.findUnique({ where: { id } });
    if (!existing) {
        throw new AppErrors("Shared config not found.", 404);
    }

    await prisma.sharedData.delete({ where: { id } });
    return { deleted: true, id };
}
