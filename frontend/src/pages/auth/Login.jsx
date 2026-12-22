
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
    FiMail,
    FiLock,
    FiLogIn,
    FiEye,
    FiEyeOff,
    FiShield,
    FiPackage,
} from "react-icons/fi";

import { useAuth } from "../../context/AuthContext";

const DEMO_CREDENTIALS = {
    admin: {
        email: "admin@inventory.com",
        password: "admin123",
        role: "admin",
    },
    warehouse: {
        email: "warehouse@inventory.com",
        password: "warehouse123",
        role: "warehouse",
    },
};

const Login = () => {
    const { login } = useAuth();

    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("warehouse");

    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");

    const successMessage = location.state?.message;

    const handleDemoLogin = (selectedRole) => {
        const credentials = DEMO_CREDENTIALS[selectedRole];

        setEmail(credentials.email);
        setPassword(credentials.password);
        setRole(credentials.role);
        setError("");
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        setError("");

        if (!email.trim() || !password || !role) {
            setError("Please fill in all fields.");
            return;
        }

        const result = login(email, password, role);

        if (!result.success) {
            setError(result.message);
            return;
        }

        if (result.user.role === "admin") {
            navigate("/admin/dashboard", { replace: true });
        } else if (result.user.role === "warehouse") {
            navigate("/warehouse/dashboard", { replace: true });
        }
    };

    return (
        <div className="auth-card">
            <div className="auth-heading">
                <div className="auth-icon">
                    <FiLogIn />
                </div>

                <h2>Welcome Back</h2>

                <p>Sign in to continue to your StockFlow account.</p>
            </div>

            {successMessage && (
                <div className="success-message">
                    {successMessage}
                </div>
            )}

            {error && (
                <div className="error-message">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Email Address</label>

                    <div className="input-wrapper">
                        <FiMail />

                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="username"
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label>Password</label>

                    <div className="input-wrapper">
                        <FiLock />

                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={
                                showPassword ? "Hide password" : "Show password"
                            }
                        >
                            {showPassword ? <FiEyeOff /> : <FiEye />}
                        </button>
                    </div>
                </div>

                <div className="form-group">
                    <label>Select Your Role</label>

                    <select
                        className="auth-select"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                    >
                        <option value="admin">Admin</option>
                        <option value="warehouse">Warehouse</option>
                    </select>
                </div>

                <button type="submit" className="auth-submit">
                    <FiLogIn />
                    <span>Login to Account</span>
                </button>
            </form>



            {/* Compact Demo Credentials */}
            <div className="demo-credentials">
                <div className="demo-heading">
                    <h3>Demo Accounts</h3>
                    <span>Quick login access</span>
                </div>

                <div className="demo-accounts-grid">
                    <div className="demo-account">
                        <div className="demo-account-title">
                            <FiShield />
                            <strong>Admin</strong>
                        </div>

                        <p>admin@inventory.com</p>
                        <p>admin123</p>

                        <button
                            type="button"
                            onClick={() => handleDemoLogin("admin")}
                        >
                            Use Admin
                        </button>
                    </div>

                    <div className="demo-account">
                        <div className="demo-account-title">
                            <FiPackage />
                            <strong>Warehouse</strong>
                        </div>

                        <p>warehouse@inventory.com</p>
                        <p>warehouse123</p>

                        <button
                            type="button"
                            onClick={() => handleDemoLogin("warehouse")}
                        >
                            Use Warehouse
                        </button>
                    </div>
                </div>
            </div>


            <div className="auth-bottom">
                <p>
                    Don't have an account?{" "}
                    <Link to="/register">Create Account</Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
