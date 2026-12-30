import sendResponse from '../utils/sendResponse.js';

const WRITE_LOCK = true;

export function writeLock(req, res, next) {
    if (WRITE_LOCK) {
        return sendResponse(res, {
            statusCode: 403,
            success: false,
            message: "Write operations are disabled"
        });
    }
}