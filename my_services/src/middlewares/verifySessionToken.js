import jwt from 'jsonwebtoken'
import sendResponse from '../utils/sendResponse.js';

export const verifySessionToken = (requireVerified = false) => {
  return (req, res, next) => {
    const token = req.cookies?.session_token;

    if (!token) {
      return sendResponse(res, {
        statusCode: 401,
        success: false,
        message: "AUTH_ERROR: ACCESS_DENIED",
      });
    }

    try {
      const verified = jwt.verify(token, process.env.SECRET_KEY);

      if (requireVerified && !verified.isVerified) {
        return sendResponse(res, {
          statusCode: 403,
          success: false,
          message: "AUTH_ERROR: USER_NOT_VERIFIED",
        });
      }

      req.user = verified;
      return next();
    } catch {
      return sendResponse(res, {
        statusCode: 403,
        success: false,
        message: "AUTH_ERROR: INVALID_OR_EXPIRED_TOKEN",
      });
    }
  };
};