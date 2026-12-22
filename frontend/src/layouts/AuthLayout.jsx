
import { Outlet } from "react-router-dom";
import { FiPackage, FiShield } from "react-icons/fi";
import { useTheme } from "../context/ThemeContext";

function AuthLayout() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="auth-layout">
      <div className="auth-topbar">
        <div className="brand-logo">
          <div className="brand-icon">
            <FiPackage />
          </div>
          <span>StockFlow</span>
        </div>

        <button
          className="theme-toggle"
          onClick={toggleTheme}
          type="button"
          aria-label="Toggle theme"
        >
          {theme === "light" ? "☾" : "☀"}
        </button>
      </div>

      <div className="auth-content">
        <div className="auth-presentation">
          <div className="presentation-icon">
            <FiShield />
          </div>

          <h1>Smart Inventory Management</h1>

          <p>
            Manage products, monitor stock, track purchases
            and sales, and keep your warehouse operations
            organized in one place.
          </p>

          <div className="presentation-points">
            <span>✓ Real-time stock monitoring</span>
            <span>✓ Smart inventory alerts</span>
            <span>✓ Complete transaction tracking</span>
          </div>
        </div>

        <div className="auth-form-wrapper">
          <Outlet />
        </div>
      </div>

      <footer className="auth-footer">
        © 2026 StockFlow Inventory Management System
      </footer>
    </div>
  );
}

export default AuthLayout;
