import express from "express"
import authMiddleware from "../middlewares/auth.middleware.js"
import accountController from "../controllers/account.controller.js"

const router = express.Router()


router.post("/", authMiddleware.protect, accountController.createAccount)



export default router