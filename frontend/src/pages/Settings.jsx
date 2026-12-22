
import { useState } from "react";

import {
    FiUser,
    FiMail,
    FiPhone,
    FiShield,
    FiSave,
    FiSun,
    FiMoon,
    FiGlobe
} from "react-icons/fi";

import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

import "../styles/settings.css";

function Settings() {
    const { user, updateProfile } = useAuth();

    const {
        theme,
        toggleTheme,
        direction,
        toggleDirection
    } = useTheme();

    const [formData, setFormData] = useState({
        name: user?.name || "",
        email: user?.email || "",
        phone: user?.phone || ""
    });

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

        setMessage("");
        setError("");
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        const result = updateProfile(formData);

        if (result?.success) {
            setMessage("Profile updated successfully.");
            setError("");
        } else {
            setError(result?.message || "Unable to update profile.");
            setMessage("");
        }
    };

    return (
        <div className="settings-page">

            <div className="page-header">
                <div>
                    <h2>Settings</h2>
                    <p>Manage your account and application preferences.</p>
                </div>
            </div>

            {/* PROFILE SETTINGS */}
            <section className="settings-card">

                <div className="settings-card-header">
                    <div className="settings-icon">
                        <FiUser />
                    </div>

                    <div>
                        <h3>Profile Information</h3>
                        <p>Update your personal account information.</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit}>

                    <div className="settings-form-grid">

                        <div className="settings-field">
                            <label>Full Name</label>

                            <div className="settings-input">
                                <FiUser />

                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="Enter your name"
                                    required
                                />
                            </div>
                        </div>

                        <div className="settings-field">
                            <label>Email Address</label>

                            <div className="settings-input">
                                <FiMail />

                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="Enter your email"
                                    required
                                />
                            </div>
                        </div>

                        <div className="settings-field">
                            <label>Phone Number</label>

                            <div className="settings-input">
                                <FiPhone />

                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    placeholder="Enter phone number"
                                />
                            </div>
                        </div>

                    </div>

                    {message && (
                        <div className="settings-success">
                            {message}
                        </div>
                    )}

                    {error && (
                        <div className="settings-error">
                            {error}
                        </div>
                    )}

                    <div className="settings-actions">
                        <button type="submit" className="settings-save-btn">
                            <FiSave />
                            Save Changes
                        </button>
                    </div>

                </form>
            </section>

            {/* ACCOUNT INFORMATION */}
            <section className="settings-card">

                <div className="settings-card-header">
                    <div className="settings-icon">
                        <FiShield />
                    </div>

                    <div>
                        <h3>Account Information</h3>
                        <p>Your account details and access permissions.</p>
                    </div>
                </div>

                <div className="account-info-grid">

                    <div className="account-info-item">
                        <span>User ID</span>
                        <strong>{user?.id || "N/A"}</strong>
                    </div>

                    <div className="account-info-item">
                        <span>Account Role</span>
                        <strong className="role-badge">
                            {user?.role || "User"}
                        </strong>
                    </div>

                    <div className="account-info-item">
                        <span>Account Status</span>
                        <strong className="status-active">
                            Active
                        </strong>
                    </div>

                </div>
            </section>

            {/* APPEARANCE SETTINGS */}
            <section className="settings-card">

                <div className="settings-card-header">
                    <div className="settings-icon">
                        <FiGlobe />
                    </div>

                    <div>
                        <h3>Appearance & Display</h3>
                        <p>Customize how StockFlow looks and feels.</p>
                    </div>
                </div>

                <div className="preference-row">

                    <div className="preference-info">
                        <strong>Application Theme</strong>
                        <span>Choose light or dark appearance.</span>
                    </div>

                    <button
                        type="button"
                        className="preference-btn"
                        onClick={toggleTheme}
                    >
                        {theme === "light" ? <FiMoon /> : <FiSun />}

                        {theme === "light" ? "Dark Mode" : "Light Mode"}
                    </button>

                </div>

                <div className="preference-row">

                    <div className="preference-info">
                        <strong>Layout Direction</strong>
                        <span>Change between left-to-right and right-to-left.</span>
                    </div>

                    <button
                        type="button"
                        className="preference-btn"
                        onClick={toggleDirection}
                    >
                        <FiGlobe />

                        {direction === "rtl" ? "Switch to LTR" : "Switch to RTL"}
                    </button>

                </div>

            </section>

        </div>
    );
}

export default Settings;
