import userModel from "../models/user.models.js";
import bcrypt from "bcryptjs"


const registerUser = async (req, res) => {

    try {
        const { email, name, password, confirmPassword } = req.body ?? {};

        if (!email || !name || !password || !confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

        if (
            typeof email !== "string" ||
            typeof name !== "string" ||
            typeof password !== "string" ||
            typeof confirmPassword !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields must be valid text values",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const trimmedName = name.trim();

        if (!normalizedEmail || !trimmedName) {
            return res.status(400).json({
                success: false,
                message: "Email and name cannot be empty",
            });
        }

        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address",
            });
        }

        const nameRegex = /^[a-zA-Z\s'.-]+$/;
        if (
            trimmedName.length < 2 ||
            trimmedName.length > 50 ||
            !nameRegex.test(trimmedName)
        ) {
            return res.status(400).json({
                success: false,
                message:
                    "Name must be 2-50 characters and contain only letters, spaces, apostrophes, dots, and hyphens",
            });
        }

        const passwordRegex =
            /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
        if (!passwordRegex.test(password)) {
            return res.status(400).json({
                success: false,
                message:
                    "Password must be at least 8 characters and include uppercase, lowercase, number, and special character (@$!%*?&)",
            });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match",
            });
        }

        // Next: check existing user, hash password, create user

        const isUserAlreadyExist = await userModel.findOne({
            email: normalizedEmail
        })

        if (isUserAlreadyExist) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists",
            });
        }

        const hashPassword = await bcrypt.hash(password, 10)

        const user = await userModel.create({
            email: normalizedEmail,
            name: trimmedName,
            password: hashPassword
        })

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                createdAt: user.createdAt,
            },
        });


    } catch (error) {
        console.error("Register user error:", error);

        if (error.name === "ValidationError") {
            const message = Object.values(error.errors)
                .map((err) => err.message)
                .join(", ");
            return res.status(400).json({
                success: false,
                message,
            });
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "User with this email already exists",
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }

}




export default { registerUser }