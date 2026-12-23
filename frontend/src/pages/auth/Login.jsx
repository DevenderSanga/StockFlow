
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import {
    FiMail,
    FiLock,
    FiLogIn,
    FiEye,
    FiEyeOff,
} from "react-icons/fi";

import { useAuth } from "../../context/AuthContext";

const Login = () => {
    const { login } = useAuth();

    const navigate = useNavigate();
    const location = useLocation();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("warehouse");

    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const successMessage = location.state?.message;

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");

        if (!email.trim() || !password || !role) {
            setError("Please fill in all fields.");
            return;
        }

        try {
            setIsSubmitting(true);

            const result = await login(email, password, role);

            if (!result.success) {
                setError(result.message);
                return;
            }

            if (result.user.role === "admin") {
                navigate("/admin/dashboard", { replace: true });
            } else if (result.user.role === "warehouse") {
                navigate("/warehouse/dashboard", { replace: true });
            }
        } catch (error) {
            setError("Unable to login. Please try again.");
        } finally {
            setIsSubmitting(false);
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
                            required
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
                            required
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
                        required
                    >
                        <option value="admin">Admin</option>
                        <option value="warehouse">Warehouse</option>
                    </select>
                </div>

                <button
                    type="submit"
                    className="auth-submit"
                    disabled={isSubmitting}
                >
                    <FiLogIn />
                    <span>
                        {isSubmitting ? "Signing in..." : "Login to Account"}
                    </span>
                </button>
            </form>

            <div className="auth-bottom">
                <p>
                    New to StockFlow?
                </p>

                <p>
                    <Link to="/company-register">
                        Register Your Company
                    </Link>
                </p>

                <p>
                    Joining an existing company?{" "}
                    <Link to="/register">
                        Create Warehouse Account
                    </Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
