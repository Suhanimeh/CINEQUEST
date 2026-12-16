
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const protect = require("../middleware/auth");

const router = express.Router();

// Return user information without password
function safeUser(user) {
    return {
        id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        createdAt: user.createdAt
    };
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
    try {
        const { name, username, email, password } = req.body;

        // Validate user input
        if (
            typeof name !== "string" || !name.trim() ||
            typeof username !== "string" ||
            !/^[a-zA-Z0-9_]{3,30}$/.test(username) ||
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            typeof password !== "string" ||
            password.length < 8
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid name, username, email, and password of at least 8 characters."
            });
        }

        // Check if account already exists
        const existingUser = await User.findOne({
            $or: [
                { email: email.trim().toLowerCase() },
                { username: username.trim().toLowerCase() }
            ]
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email or username already exists."
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create user
        const user = await User.create({
            name: name.trim(),
            username: username.trim().toLowerCase(),
            email: email.trim().toLowerCase(),
            passwordHash
        });

        return res.status(201).json({
            success: true,
            message: "Account registered successfully",
            user: safeUser(user)
        });

    } catch (error) {
        console.error("Registration error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email or username already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Registration failed"
        });
    }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required."
            });
        }

        // Find user
        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+passwordHash");

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Compare password
        const passwordMatches = await bcrypt.compare(
            password,
            user.passwordHash
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password."
            });
        }

        // Check JWT secret
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is missing from .env file");
        }

        // Generate JWT token
        const token = jwt.sign(
            { userId: user._id },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
res.cookie("cinequestToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 1000,
    path: "/"
});

return res.status(200).json({
    success: true,
    message: "Login successful",
    token,
    expiresIn: "1h",
    user: safeUser(user)
});

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            success: false,
            message: "Login failed"
        });
    }
});
// POST /api/auth/logout
router.post("/logout", (req, res) => {
    res.clearCookie("cinequestToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/"
    });

    return res.status(200).json({
        success: true,
        message: "Logged out successfully."
    });
});
// GET /api/auth/me
router.get("/me", protect, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User account no longer exists."
            });
        }

        return res.status(200).json({
            success: true,
            user: safeUser(user)
        });

    } catch (error) {
        console.error("Get account error:", error);

        return res.status(500).json({
            success: false,
            message: "Could not retrieve account."
        });
    }
});

module.exports = router;
