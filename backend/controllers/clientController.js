
const Client = require("../models/Client");
const User = require("../models/User");
const bcrypt = require("bcryptjs");

// REGISTER COMPANY WITH ITS ADMIN
const registerClient = async (req, res) => {
    let client;

    try {
        const {
            companyName,
            companyEmail,
            name,
            email,
            password,
            phone,
            address,
        } = req.body;

        if (!companyName || !companyEmail || !name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields",
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 6 characters",
            });
        }

        const normalizedCompanyEmail = companyEmail.trim().toLowerCase();
        const normalizedEmail = email.trim().toLowerCase();

        const existingClient = await Client.findOne({
            email: normalizedCompanyEmail,
        });

        if (existingClient) {
            return res.status(409).json({
                success: false,
                message: "Company email already registered",
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Admin email already registered",
            });
        }

        // Create company
        client = await Client.create({
            companyName,
            email: normalizedCompanyEmail,
            phone,
            address,
        });

        // Hash Admin password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Create the company's single Admin
        const admin = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword,
            role: "admin",
            clientId: client._id,
        });

        return res.status(201).json({
            success: true,
            message: "Company and Admin registered successfully",
            client: {
                id: client._id,
                companyName: client.companyName,
            },
            user: {
                id: admin._id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
            },
        });
    } catch (error) {
    
        if (client) {
            await Client.findByIdAndDelete(client._id);
        }

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This company or Admin account is already registered.",
            });
        }

        console.error("Company registration error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Company registration failed. Please try again.",
        });
    }
};

module.exports = { registerClient };
