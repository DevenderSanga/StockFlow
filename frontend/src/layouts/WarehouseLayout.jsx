
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useState } from "react";

import {
    FiGrid,
    FiPackage,
    FiArrowDownCircle,
    FiArrowUpCircle,
    FiAlertTriangle,
    FiClock,
    FiLogOut,
    FiSun,
    FiMoon,
    FiMenu,
    FiRepeat,
    FiUsers,
    FiSettings
} from "react-icons/fi";

import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

function WarehouseLayout() {
    const { user, logout } = useAuth();

    const {
        theme,
        toggleTheme,
        toggleDirection
    } = useTheme();

    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const menuItems = [
        { name: "Dashboard", path: "/warehouse/dashboard", icon: FiGrid },
        { name: "Products", path: "/warehouse/products", icon: FiPackage },
        { name: "Stock Updates", path: "/warehouse/stock", icon: FiArrowDownCircle },
        { name: "Suppliers", path: "/warehouse/suppliers", icon: FiUsers },
        { name: "Purchases", path: "/warehouse/purchases", icon: FiArrowDownCircle },
        { name: "Sales", path: "/warehouse/sales", icon: FiArrowUpCircle },
        { name: "Low Stock Alerts", path: "/warehouse/alerts", icon: FiAlertTriangle },
        { name: "Transactions", path: "/warehouse/transactions", icon: FiClock },
         { name: "Settings", path: "/warehouse/settings", icon: FiSettings }
    ];

    const handleLogout = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <div className="app-shell">
            {sidebarOpen && (
                <div
                    className="sidebar-backdrop"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
                <div className="sidebar-brand">
                    <div className="brand-icon">S</div>
                    <span>StockFlow</span>
                </div>

                <div className="sidebar-label">WAREHOUSE MENU</div>

                <nav className="sidebar-nav">
                    {menuItems.map(item => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/warehouse/dashboard"}
                                className={({ isActive }) =>
                                    `sidebar-link ${isActive ? "active" : ""}`
                                }
                                onClick={() => setSidebarOpen(false)}
                            >
                                <Icon />
                                <span>{item.name}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="sidebar-bottom">
                    <button
                        className="sidebar-link logout-link"
                        onClick={handleLogout}
                    >
                        <FiLogOut />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            <main className="main-area">
                <header className="topbar">
                    <button
                        className="icon-button mobile-menu"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                    >
                        <FiMenu />
                    </button>

                    <div className="topbar-heading">
                        <span>Inventory Management</span>
                        <small>Warehouse Workspace</small>
                    </div>

                    <div className="topbar-actions">
                        <button
                            className="icon-button"
                            onClick={toggleDirection}
                            title="Change text direction"
                        >
                            <FiRepeat />
                        </button>

                        <button
                            className="icon-button"
                            onClick={toggleTheme}
                            title="Change theme"
                        >
                            {theme === "light" ? <FiMoon /> : <FiSun />}
                        </button>

                        <div className="user-profile">
                            <div className="avatar">
                                {user?.name?.charAt(0).toUpperCase()}
                            </div>

                            <div className="user-info">
                                <strong>{user?.name}</strong>
                                <small>Warehouse  Manager</small>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="page-content">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}

export default WarehouseLayout;
