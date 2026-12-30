// middlewares/typeCheck.js
import sendResponse from '../utils/sendResponse.js';

export function typeCheck(req, res, next) {
  const {
    name,
    slug,
    category,
    subCategory,
    description,
    brand,
    sku,
    price,
    discountPrice,
    stock,
    images,
    attributes,
    tags,
    status,
  } = req.body;

  // Required fields check
  if (!name || !category || !description || !brand || price === undefined || stock === undefined) {
    return sendResponse(res, {
      statusCode: 400,
      success: false,
      message: "Required fields missing: name, category, description, brand, price, stock",
    });
  }

  // Type checks
  if (typeof name !== "string" || typeof category !== "string" || typeof description !== "string" || typeof brand !== "string") {
    return sendResponse(res, { statusCode: 400, success: false, message: "Name, category, description, and brand must be strings" });
  }

  if (subCategory && typeof subCategory !== "string") {
    return sendResponse(res, { statusCode: 400, success: false, message: "SubCategory must be a string" });
  }

  if (isNaN(Number(price)) || price < 0) {
    return sendResponse(res, { statusCode: 400, success: false, message: "Price must be a positive number" });
  }

  if (discountPrice !== undefined && (isNaN(Number(discountPrice)) || discountPrice < 0)) {
    return sendResponse(res, { statusCode: 400, success: false, message: "DiscountPrice must be a positive number" });
  }

  if (isNaN(Number(stock)) || stock < 0) {
    return sendResponse(res, { statusCode: 400, success: false, message: "Stock must be a positive number" });
  }

  if (images && !Array.isArray(images)) {
    return sendResponse(res, { statusCode: 400, success: false, message: "Images must be an array of strings" });
  }

  if (tags && !Array.isArray(tags)) {
    return sendResponse(res, { statusCode: 400, success: false, message: "Tags must be an array of strings" });
  }

  if (attributes && typeof attributes !== "object") {
    return sendResponse(res, { statusCode: 400, success: false, message: "Attributes must be an object" });
  }

  if (status && !["active", "inactive", "draft"].includes(status)) {
    return sendResponse(res, { statusCode: 400, success: false, message: "Status must be 'active', 'inactive' or 'draft'" });
  }

  next();
}