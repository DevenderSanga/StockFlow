
const User = require("../models/User");
const Invitation = require("../models/Invitation");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// REGISTER WAREHOUSE USER
const registerUser = async (req, res) => {
    try {
        const { name, email, password, invitationToken } = req.body;

        if (!name || !email || !password || !invitationToken) {
            return res.status(400).json({
                success: false,
                message: "Name, email, password and invitation token are required",
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const invitation = await Invitation.findOneAndUpdate(
            {
                token: invitationToken,
                email: normalizedEmail,
                used: false,
                expiresAt: { $gt: new Date() },
            },
            {
                $set: { used: true },
            },
            {
                new: false,
            }
        );

        if (!invitation) {
            return res.status(400).json({
                success: false,
                message: "Invalid, expired or already used invitation",
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: "warehouse",
            clientId: invitation.clientId,
        });



        res.status(201).json({
            success: true,
            message: "Warehouse registration successful",
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                clientId: user.clientId,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// LOGIN USER
const loginUser = async (req, res) => {
    try {
        const { email, password, role } = req.body;

        if (!email || !password || !role) {
            return res.status(400).json({
                success: false,
                message: "Please provide email, password and role",
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        if (user.role !== role) {
            return res.status(403).json({
                success: false,
                message: "Selected role does not match your account",
            });
        }

        const token = jwt.sign(
            {
                id: user._id,
                role: user.role,
                clientId: user.clientId,
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                clientId: user.clientId,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

module.exports = { registerUser, loginUser };
