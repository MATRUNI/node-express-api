import mongoose from "mongoose";
import APIConfig from "../models/API_Config.js";
import API from "../models/API.js";
import AppErrors from "../utils/AppErrors.js";

function assertOwnership(apiDoc, user) {
    if (!apiDoc) {
        throw new AppErrors("API not found.", 404);
    }
    if (user.role === "admin") return;

    const isOwnerById = apiDoc.ownerId && apiDoc.ownerId === user.userId;
    const isOwnerByUsername = !apiDoc.ownerId && apiDoc.developer && apiDoc.developer === user.username;
    if (!isOwnerById && !isOwnerByUsername) {
        throw new AppErrors("FORBIDDEN_NOT_OWNER", 403);
    }
}

export const getById = async (id) => {
    const data = await APIConfig.findById(id);

    if (!data) {
        throw new AppErrors("Not found.", 404);
    }

    return data;
};

export async function createAPI(config, details, user) {
    const id = new mongoose.Types.ObjectId();
    const detailsPayload = {
        _id: id,
        ...details,
        developer: user.username ?? details.developer ?? null,
        ownerId: user.userId,
        hasConfig: true
    };

    const detailsCreate = await API.create(detailsPayload);
    try {
        const configCreate = await APIConfig.create({ _id: id, ...config });
        return {
            api: detailsCreate,
            config: configCreate
        };
    } catch (error) {
        // Roll back API doc if ConfigDB write fails across separate connections
        await API.deleteOne({ _id: id }).catch(() => {});
        throw error;
    }
}

export async function listAPIsWithFilters({ search = "", status = "", ownerId = "", page = 1, limit = 20 }, scopeUser = null) {
    const filter = {};
    if (scopeUser) {
        filter.$or = [
            { ownerId: scopeUser.userId },
            ...(scopeUser.username ? [{ ownerId: null, developer: scopeUser.username }] : [])
        ];
    } else if (ownerId) {
        filter.ownerId = ownerId;
    }

    if (status) {
        filter.status = status;
    }

    if (search) {
        const regex = new RegExp(search, "i");
        filter.$and = [
            ...(filter.$and || []),
            { $or: [{ name: regex }, { description: regex }, { endpoint: regex }, { category: regex }] }
        ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
        API.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limitNum).lean(),
        API.countDocuments(filter)
    ]);

    const ids = items.map((item) => item._id);
    const configs = ids.length > 0
        ? await APIConfig.find({ _id: { $in: ids } }, { _id: 1, endpoints: 1 }).lean()
        : [];
    const endpointCountMap = new Map(
        configs.map((c) => [String(c._id), Array.isArray(c.endpoints) ? c.endpoints.length : 0])
    );

    const enriched = items.map((item) => ({
        ...item,
        endpointCount: endpointCountMap.get(String(item._id)) ?? 0
    }));

    return { items: enriched, total, page: pageNum, limit: limitNum };
}

export async function getAPIPairById(id, user, enforceOwnership = true) {
    const [api, config] = await Promise.all([
        API.findById(id),
        APIConfig.findById(id)
    ]);

    if (enforceOwnership) {
        assertOwnership(api, user);
    } else if (!api) {
        throw new AppErrors("API not found.", 404);
    }

    return { api, config };
}

export async function updateAPIPairById(id, { config, details }, user, enforceOwnership = true) {
    const existingApi = await API.findById(id);
    if (enforceOwnership) {
        assertOwnership(existingApi, user);
    } else if (!existingApi) {
        throw new AppErrors("API not found.", 404);
    }

    const updates = [];
    if (details) {
        const sanitizedDetails = { ...details };
        delete sanitizedDetails.ownerId;
        if (config) sanitizedDetails.hasConfig = true;
        updates.push(API.findByIdAndUpdate(id, { $set: sanitizedDetails }, { returnDocument: 'after', runValidators: true }));
    } else {
        updates.push(Promise.resolve(existingApi));
    }

    if (config) {
        updates.push(APIConfig.findByIdAndUpdate(id, { $set: config }, { returnDocument: 'after', upsert: true, runValidators: true }));
    } else {
        updates.push(APIConfig.findById(id));
    }

    const [updatedApi, updatedConfig] = await Promise.all(updates);
    return { api: updatedApi, config: updatedConfig };
}

export async function deleteAPIPairById(id, user, enforceOwnership = true) {
    const existingApi = await API.findById(id);
    if (enforceOwnership) {
        assertOwnership(existingApi, user);
    } else if (!existingApi) {
        throw new AppErrors("API not found.", 404);
    }

    await Promise.all([
        API.deleteOne({ _id: id }),
        APIConfig.deleteOne({ _id: id })
    ]);

    return { deleted: true, id };
}

export async function updateAPIStatusById(id, status) {
    const updated = await API.findByIdAndUpdate(
        id,
        { $set: { status } },
        { returnDocument: 'after', runValidators: true }
    );
    if (!updated) {
        throw new AppErrors("API not found.", 404);
    }
    return updated;
}

export const setAPIConfig = async (config, id) => {
    const { title } = config;
    const apiconfog = new APIConfig(config);

    try {
        const [data] = await Promise.all([
            API.findById(id),
            apiconfog.validate()
        ]);

        if (!data || !title.includes(data.name)) {
            return { success: false, message: "API doesn't exist" };
        }

        const [creation] = await Promise.all([
            APIConfig.create({ _id: id, ...config }),
            API.updateOne({ _id: id }, { $set: { hasConfig: true } })
        ]);
        return { success: true, data: creation };
    } catch (error) {
        return { success: false, message: "Validation error", error };
    }
};