import accountModel from "../models/account.models.js";



const createAccount = async (req, res) => {
    try {
        const user = req.user;

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized",
            });
        }

        const { currency } = req.body ?? {};

        if (currency !== undefined && typeof currency !== "string") {
            return res.status(400).json({
                success: false,
                message: "Currency must be a valid text value",
            });
        }

        const account = await accountModel.create({
            user: user._id,
            ...(currency !== undefined && { currency }),
        });

        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            account: {
                id: account._id,
                user: account.user,
                status: account.status,
                currency: account.currency,
                createdAt: account.createdAt,
            },
        });
    } catch (error) {
        console.error("Create account error:", error);

        if (error.name === "ValidationError") {
            const message = Object.values(error.errors)
                .map((err) => err.message)
                .join(", ");
            return res.status(400).json({
                success: false,
                message,
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};

export default { createAccount };
