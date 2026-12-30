import express from 'express'
import { becomeDev, getMe, getUserProfile } from '../controller/userController.js';
import verifyToken, { verifyUser } from '../middlewares/verifyToken.js' 
const router=express.Router();
router.use(verifyToken,verifyUser)
router.get('/me',getMe)
router.get('/profile',getUserProfile)
router.post('/become-dev',becomeDev)

export default router