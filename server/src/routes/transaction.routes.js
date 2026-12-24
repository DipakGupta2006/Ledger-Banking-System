import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
const router = express.Router()
import transactionController from "../controllers/transaction.controller.js";

 

router.post("/", authMiddleware.protect, transactionController.createTransaction)



export default router