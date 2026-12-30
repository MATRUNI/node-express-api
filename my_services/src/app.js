import express from'express';
import cookieParser from 'cookie-parser'
import globalErrorHandlers from './middlewares/errorMiddleWare.js'
import sendResponse from './utils/sendResponse.js';
import APIRouter from './routes/APIRoute.js'
import AuthRoute from './routes/AuthRoute.js'
import UserRoute from './routes/UserRoute.js'

import cors from 'cors'
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { requireApiKey } from './middlewares/requireApiKey.js';
import { blockBots } from './middlewares/blockBots.js';
import runtimeRouter from './routes/runtimeRoute.js';
import APIConfig from './routes/APIConfig_Route.js';
import audioRouter from './routes/AudioRoute.js';
import sharingRoute from './routes/SharingAndNotification.js';
import devRouter from './routes/DevRoute.js';
import adminRouter from './routes/AdminRoute.js';
import passport from "passport"
import './config/passport.js'
import { allowedOrigins } from './utils/cors.js';

const app=express();

app.set('trust proxy', 1);

app.use(cors({
  origin: allowedOrigins,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  credentials: true,
}));

app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
}));

// Apply Bot Blocker and API Key requirement early in the stack
app.use(blockBots);
app.use(requireApiKey);

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: process.env.NODE_ENV === 'local' ? 10000 : 100, // High limit for local testing
    message: "Too many requests from this IP, please try again after 15 minutes"
});
app.use(apiLimiter);

app.use((req, res, next) => {
    if (req.originalUrl.startsWith('/api/share')) {
        express.json({ limit: '100kb' })(req, res, next);
    } else {
        express.json({ limit: '10kb' })(req, res, next);
    }
});
app.use(cookieParser());
app.use(passport.initialize())

// Printing the route and method server is receiving
app.use((req,res,next)=>{
    console.log(`REQUEST: [${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});
// for waking the cold server
app.get('/health',(req,res)=>{
    return sendResponse(res, { statusCode: 200, success: true, message: "OK", data: { health: "OK" } });
})

app.use('/api',APIRouter)
app.use('/api/auth',AuthRoute)
app.use('/api/users',UserRoute)
app.use('/api/dev',devRouter)
app.use('/api/admin',adminRouter)
app.use('/api/audio',audioRouter)
app.use('/api/share',sharingRoute)
app.use('/config',APIConfig)
app.use('/runtime',runtimeRouter)

app.use(globalErrorHandlers)
export default app;