
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
    FiUser,
    FiMail,
    FiLock,
    FiKey,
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
        invitationToken: "",
    });

    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((previous) => ({
            ...previous,
            [name]: value,
        }));

        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (form.password.length < 6) {
            setError("Password must contain at least 6 characters.");
            return;
        }

        if (form.password !== form.confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (!form.invitationToken.trim()) {
            setError("Please enter your invitation token.");
            return;
        }

        try {
            setIsSubmitting(true);

            const result = await register({
                name: form.name,
                email: form.email,
                password: form.password,
                invitationToken: form.invitationToken,
            });

            if (!result.success) {
                setError(result.message);
                return;
            }

            navigate("/login", {
                replace: true,
                state: {
                    message: result.message,
                },
            });
        } catch (error) {
            setError("Unable to register. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="auth-card">

            <div className="auth-heading">
                <h2>Create Account</h2>
                <p>Register using your company invitation.</p>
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
                            placeholder="Enter your invited email"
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
                    <label>Company Invitation Token</label>

                    <div className="input-with-icon">
                        <FiKey />

                        <input
                            type="text"
                            name="invitationToken"
                            placeholder="Enter your invitation token"
                            value={form.invitationToken}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    className="auth-submit"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? "Creating Account..." : "Create Account"}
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
