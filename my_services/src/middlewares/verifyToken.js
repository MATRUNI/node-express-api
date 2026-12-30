import jwt from 'jsonwebtoken'
import sendResponse from '../utils/sendResponse.js';

export default async function verifyToken(req,res,next)
{
    const token = req.cookies?.access_token;
    if(!token) return sendResponse(res, { statusCode: 401, success: false, message: "Access Denied" });
    
    try 
    {
        const verified = jwt.verify(token, process.env.SECRET_KEY)
        if (verified.type !== "access") 
        {
            return sendResponse(res, { statusCode: 403, success: false, message: "Invalid token type" });
        }
        req.user=verified;
        next() 
    } 
    catch (error) 
    {
        return sendResponse(res, { statusCode: 403, success: false, message: "Invalid or Expired Token" });
    }
}

export function verifyAdmin(req, res, next)
{ 
    if (req.user.role !== "admin") return sendResponse(res, { statusCode: 403, success: false, message: "Admin access required" });
    next();
}

export function verifyDev(req, res, next) 
{ 
    if (!["admin", "dev"].includes(req.user.role)) return sendResponse(res, { statusCode: 403, success: false, message: "Developer access required" });
    next();
}

export function verifyUser(req, res, next) 
{ 
    if (!["admin", "dev","user"].includes(req.user.role)) return sendResponse(res, { statusCode: 403, success: false, message: "Invalid Token" });
    next();
}