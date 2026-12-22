
const crypto = require("crypto");
const Invitation = require("../models/Invitation");
const User = require("../models/User");

// CREATE WAREHOUSE INVITATION
const createInvitation = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid Warehouse email address",
            });
        }

        if (req.user.role !== "admin" || !req.user.clientId) {
            return res.status(403).json({
                success: false,
                message: "Only a company Admin can invite Warehouse users",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        // Check whether user already exists
        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered",
            });
        }

        // Remove previous unused invitations for this email
        await Invitation.deleteMany({
            email: normalizedEmail,
            clientId: req.user.clientId,
            used: false,
        });

        // Generate secure invitation token
        const token = crypto.randomBytes(32).toString("hex");

        const expiresAt = new Date(
            Date.now() + 24 * 60 * 60 * 1000
        );

        const invitation = await Invitation.create({
            email: normalizedEmail,
            token,
            clientId: req.user.clientId,
            createdBy: req.user._id,
            expiresAt,
        });

        return res.status(201).json({
            success: true,
            message: "Warehouse invitation created successfully",
            invitation: {
                email: invitation.email,
                token,
                expiresAt: invitation.expiresAt,
            },
        });
    } catch (error) {
        console.error("Warehouse invitation error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to create Warehouse invitation. Please try again.",
        });
    }
};

module.exports = { createInvitation };
