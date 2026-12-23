
import { Outlet, NavLink, useNavigate } from "react-router-dom";

import {
    FiGrid,
    FiPackage,
    FiUsers,
    FiTruck,
    FiShoppingCart,
    FiBarChart2,
    FiSettings,
    FiLogOut,
    FiSun,
    FiMoon,
    FiMenu,
    FiRepeat,
    FiBell
} from "react-icons/fi";

import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

import { useState } from "react";

function AdminLayout() {
    const { user, logout } = useAuth();

    const {
        theme,
        toggleTheme,
        toggleDirection
    } = useTheme();

    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const menuItems = [
        { name: "Dashboard", path: "/admin/dashboard", icon: FiGrid },
        { name: "Warehouse Users", path: "/admin/warehouse-users", icon: FiUsers },
        { name: "Products", path: "/admin/products", icon: FiPackage },
        { name: "Stock", path: "/admin/stock", icon: FiBarChart2 },
        { name: "Suppliers", path: "/admin/suppliers", icon: FiUsers },
        { name: "Purchases", path: "/admin/purchases", icon: FiTruck },
        { name: "Sales", path: "/admin/sales", icon: FiShoppingCart },
        { name: "Alerts", path: "/admin/alerts", icon: FiBell },
        { name: "Transactions", path: "/admin/transactions", icon: FiRepeat },
        { name: "Reports", path: "/admin/reports", icon: FiBarChart2 },
        { name: "Settings", path: "/admin/settings", icon: FiSettings }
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

                <div className="sidebar-label">MAIN MENU</div>

                <nav className="sidebar-nav">
                    {menuItems.map(item => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/admin/dashboard"}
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
                        <small>Admin Workspace</small>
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
                                <small>Administrator</small>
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

export default AdminLayout;
