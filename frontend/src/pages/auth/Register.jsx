
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    FiUser,
    FiMail,
    FiLock
} from "react-icons/fi";

import { useAuth } from "../../context/AuthContext";

function Register() {
    const navigate = useNavigate();
    const { register } = useAuth();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "warehouse"
    });

    const [error, setError] = useState("");

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value
        }));

        setError("");
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (form.password.length < 6) {
            setError("Password must contain at least 6 characters.");
            return;
        }

        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        const result = register({
            name: form.name,
            email: form.email,
            password: form.password,
            role: form.role
        });

        if (!result.success) {
            setError(result.message);
            return;
        }

        navigate("/login", {
            replace: true,
            state: {
                message: result.message
            }
        });
    };

    return (
        <div className="auth-card">

            <div className="auth-heading">
                <h2>Create Account</h2>
                <p>Register to start managing your inventory.</p>
            </div>

            {error && (
                <div className="auth-error">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit}>

                <div className="form-group">
                    <label>Full Name</label>

                    <div className="input-with-icon">
                        <FiUser />

                        <input
                            type="text"
                            name="name"
                            placeholder="Enter your full name"
                            value={form.name}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label>Email Address</label>

                    <div className="input-with-icon">
                        <FiMail />

                        <input
                            type="email"
                            name="email"
                            placeholder="Enter your email"
                            value={form.email}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label>Password</label>

                    <div className="input-with-icon">
                        <FiLock />

                        <input
                            type="password"
                            name="password"
                            placeholder="Minimum 6 characters"
                            value={form.password}
                            onChange={handleChange}
                            minLength={6}
                            required
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label>Confirm Password</label>

                    <div className="input-with-icon">
                        <FiLock />

                        <input
                            type="password"
                            name="confirmPassword"
                            placeholder="Confirm your password"
                            value={form.confirmPassword}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                <div className="form-group">
                    <label>Account Role</label>

                    <select
                        name="role"
                        value={form.role}
                        onChange={handleChange}
                    >
                        <option value="warehouse">
                            Warehouse Manager
                        </option>

                        <option value="admin">
                            Administrator 
                        </option>
                    </select>
                </div>

                <button
                    type="submit"
                    className="auth-submit"
                >
                    Create Account
                </button>

            </form>

            <div className="auth-bottom">
                Already have an account?{" "}
                <Link to="/login">Sign In</Link>
            </div>

        </div>
    );
}

export default Register;
