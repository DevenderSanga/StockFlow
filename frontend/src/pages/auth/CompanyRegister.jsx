
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  FiUser,
  FiMail,
  FiLock,
  FiBriefcase,
  FiPhone,
  FiMapPin,
} from "react-icons/fi";

import { useAuth } from "../../context/AuthContext";

function CompanyRegister() {
  const navigate = useNavigate();
  const { registerCompany } = useAuth();

  const [form, setForm] = useState({
    companyName: "",
    companyEmail: "",
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    phone: "",
    address: "",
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

    try {
      setIsSubmitting(true);

      const result = await registerCompany({
        companyName: form.companyName,
        companyEmail: form.companyEmail,
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        address: form.address,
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
      setError("Unable to register company. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="auth-heading">
        <h2>Register Your Company</h2>
        <p>Create your company account and become its Admin.</p>
      </div>

      {error && (
        <div className="auth-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Company Name</label>

          <div className="input-with-icon">
            <FiBriefcase />

            <input
              type="text"
              name="companyName"
              placeholder="Enter company name"
              value={form.companyName}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Company Email</label>

          <div className="input-with-icon">
            <FiMail />

            <input
              type="email"
              name="companyEmail"
              placeholder="Enter company email"
              value={form.companyEmail}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Admin Full Name</label>

          <div className="input-with-icon">
            <FiUser />

            <input
              type="text"
              name="name"
              placeholder="Enter Admin full name"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Admin Email Address</label>

          <div className="input-with-icon">
            <FiMail />

            <input
              type="email"
              name="email"
              placeholder="Enter Admin email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Phone Number</label>

          <div className="input-with-icon">
            <FiPhone />

            <input
              type="tel"
              name="phone"
              placeholder="Enter phone number"
              value={form.phone}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Company Address</label>

          <div className="input-with-icon">
            <FiMapPin />

            <input
              type="text"
              name="address"
              placeholder="Enter company address"
              value={form.address}
              onChange={handleChange}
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

        <button
          type="submit"
          className="auth-submit"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? "Registering Company..."
            : "Register Company"}
        </button>
      </form>

      <div className="auth-bottom">
        Already have an account?{" "}
        <Link to="/login">Sign In</Link>
      </div>
    </div>
  );
}

export default CompanyRegister;

