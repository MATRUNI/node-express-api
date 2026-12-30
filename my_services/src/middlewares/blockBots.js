import { isbot } from 'isbot';
import sendResponse from '../utils/sendResponse.js';

export function blockBots(req, res, next) {
    const userAgent = req.get('User-Agent');
    
    // Check if the user agent is a known bot/crawler
    if (userAgent && isbot(userAgent)) {
        console.warn(`[SECURITY] Blocked known bot/crawler. IP: ${req.ip}, User-Agent: ${userAgent}`);
        return sendResponse(res, {
            statusCode: 403,
            success: false,
            message: "Forbidden: Bot access is strictly prohibited"
        });
    }

    next();
}
