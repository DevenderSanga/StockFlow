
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

        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered",
            });
        }

        await Invitation.deleteMany({
            email: normalizedEmail,
            clientId: req.user.clientId,
            used: false,
        });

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


// GET REGISTERED WAREHOUSE USERS
const getWarehouseUsers = async (req, res) => {
    try {
        const users = await User.find({
            clientId: req.user.clientId,
            role: "warehouse",
        })
            .select("name email role createdAt")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: users.length,
            users,
        });
    } catch (error) {
        console.error("Get Warehouse users error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch Warehouse users.",
        });
    }
};


// GET COMPANY INVITATIONS
const getInvitations = async (req, res) => {
    try {
        const invitations = await Invitation.find({
            clientId: req.user.clientId,
        })
            .select("email expiresAt used createdAt")
            .sort({ createdAt: -1 });

        const formattedInvitations = invitations.map((invitation) => {
            let status = "Pending";

            if (invitation.used) {
                status = "Used";
            } else if (new Date(invitation.expiresAt) <= new Date()) {
                status = "Expired";
            }

            return {
                id: invitation._id,
                email: invitation.email,
                status,
                expiresAt: invitation.expiresAt,
                createdAt: invitation.createdAt,
            };
        });

        return res.status(200).json({
            success: true,
            count: formattedInvitations.length,
            invitations: formattedInvitations,
        });
    } catch (error) {
        console.error("Get invitations error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch invitations.",
        });
    }
};


module.exports = {
    createInvitation,
    getWarehouseUsers,
    getInvitations,
};
