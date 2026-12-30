import { asyncHandler } from '../utils/asyncHandler.js';
import { getData, 
    deleteData, 
    createData,
    getDataByID,
    updateData, 
    byUserName} from '../services/ProductLogic.js';
import { ObjectId } from 'mongodb';
import sendResponse from '../utils/sendResponse.js';

const allowedSortFields = new Set([
    "price",
    "name",
    "createdAt",
    "updatedAt"
]);

export const getAllProducts = asyncHandler(async (req, res) => {
    const {
        page = 1,
        limit = 100,
        random = false,
        sort,
        order = "asc",
        ...filters
    } = req.query;

    if (sort && !allowedSortFields.has(sort)) {
        return sendResponse(res, { statusCode: 400, success: false, message: `Sorting by "${sort}" is not supported.` });
    }
    const data = await getData({
        page: Number(page)||1,
        limit: Number(limit)||10,
        random: random === "true",
        sort,
        order,
        filters
    });
    return sendResponse(res, { statusCode: 200, success: true, message: "Products fetched successfully", data });
});
export const getRandomProducts = asyncHandler(async (req, res) => {
    let limit = Number(req.params.limit ?? 10) 

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        return sendResponse(res, {
            statusCode: 400,
            success: false,
            message: "Limit must be between 1 and 100."
        });
    }

    const data = await getData({page:1,limit,random:true,sort:false,order:"asc",filters:{}});
    return sendResponse(res, { statusCode: 200, success: true, message: "Products fetched successfully", data });
});

export const getProductByID = asyncHandler(async (req, res)=>
{
    const {id} = req.params
    if(!ObjectId.isValid(id))
    {
        return sendResponse(res, { statusCode: 400, success: false, message: "Invalid product ID." });
    }
    const data =  await getDataByID(id,req.user.username);
    if (!data) {
        return sendResponse(res, { statusCode: 404, success: false, message: "Product not found" });
    }
    return sendResponse(res, { statusCode: 200, success: true, message: "Product fetched successfully", data });
})


export const createProduct = asyncHandler(async (req, res) => {
    const data = await createData(req.verifiedProduct);
    return sendResponse(res, { statusCode: 201, success: true, message: "Product created successfully.", data });
});

export const deleteProduct = asyncHandler(async (req, res) => {
    let { id } = req.params;
    if(!ObjectId.isValid(id))
    {
        return sendResponse(res, { statusCode: 400, success: false, message: "Invalid product ID." });
    }
    const data = await deleteData({_id: id,owner: req.user.username})
    if(!data)
    {
        return sendResponse(res, { statusCode: 404, success: false, message: "Product not found." });
    }
    return sendResponse(res, { statusCode: 200, success: true, message: "Product deleted successfully.", data });
});

export const patchData = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if(!ObjectId.isValid(id))
        return sendResponse(res, { statusCode: 400, success: false, message: "Invalid product ID." });
    const update  = req.verifiedProduct;
    const data = await updateData(
        { 
            _id: id,
            owner: req.user.username
        },
        update
    );

    if (!data) {
        return sendResponse(res, {
            statusCode: 404,
            success: false,
            message: "Product not found or unauthorized access."
        });
    }

    return sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Product updated successfully.",
        data,
    });
});

export const getProductByUsername = asyncHandler(async(req,res)=>{
    const {username} = req.params
    if(username.toUpperCase() === "MATRUNI" )
    {
        return sendResponse(res, { statusCode: 200, success: true, message: "Full access available. Fetch all products using the GET endpoint." });
    }
    const data = await byUserName(username);
    if(!data || data.length === 0)
    {
        return sendResponse(res, { statusCode: 404, success: false, message: "No product found." });
    }
    return sendResponse(res, { statusCode: 200, success: true, message: "Products fetched successfully", data });
})