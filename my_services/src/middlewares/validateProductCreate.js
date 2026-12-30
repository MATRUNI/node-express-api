import whitelist from '../utils/ProductWhiteList.js';
import { productFields } from '../utils/AllowedProductFields.js';
import { makeSKU,makeSlug } from '../utils/genericHelper.js';
import SandboxProduct from '../models/sandBox/Products.js';
import sendResponse from '../utils/sendResponse.js';

export const validateProductCreate = async (req, res, next) => {
    try {
        
        const sanitizedData = whitelist(req.body,productFields.create)
        const data = {
            ...sanitizedData,
            slug: makeSlug(req.body.name),
            sku: makeSKU(),
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
            owner: req.user.username
        };

        const productInstance = new SandboxProduct(data);
        
        await productInstance.validate();
        req.verifiedProduct = data
        next();
    } catch (error) {
        return sendResponse(res, {
            statusCode: 400,
            success: false,
            message: "Validation failed",
            data: { details: error.errors || error.message }
        });
    }
};
export const validateProductPatch = async (req, res, next) => {
    try {
        const sanitizedData = whitelist(req.body,productFields.update)

        req.verifiedProduct = sanitizedData
        next();
    } catch (error) {

        return sendResponse(res, {
            statusCode: 400,
            success: false,
            message: "Validation failed",
            data: { details: error.errors || error.message }
        });
    }
};
