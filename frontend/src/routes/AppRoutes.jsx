
import {
    Routes,
    Route,
    Navigate,
    Outlet,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

import AuthLayout from "../layouts/AuthLayout";
import AdminLayout from "../layouts/AdminLayout";
import WarehouseLayout from "../layouts/WarehouseLayout";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";
import CompanyRegister from "../pages/auth/CompanyRegister";

import AdminDashboard from "../pages/admin/Dashboard";
import WarehouseDashboard from "../pages/warehouse/Dashboard";

import Products from "../pages/Products";
import Stock from "../pages/Stock";
import Suppliers from "../pages/Suppliers";
import Purchases from "../pages/Purchases";
import Sales from "../pages/Sales";
import Alerts from "../pages/Alerts";
import Transactions from "../pages/Transactions";
import Reports from "../pages/Reports";
import Settings from "../pages/Settings";
import WarehouseUsers from "../pages/admin/WarehouseUsers";

function LoadingScreen() {
    return (
        <div className="page-container">
            <div className="page-header">
                <h2>Loading StockFlow...</h2>
                <p>Please wait while we verify your account.</p>
            </div>
        </div>
    );
}

function WarehouseUsersPlaceholder() {
    return (
        <div className="page-container">
            <div className="page-header">
                <h2>Warehouse Users</h2>
                <p>Manage your company's warehouse accounts.</p>
            </div>
        </div>
    );
}

function RoleRedirect() {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <LoadingScreen />;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return (
        <Navigate
            to={
                user.role === "admin"
                    ? "/admin/dashboard"
                    : "/warehouse/dashboard"
            }
            replace
        />
    );
}

function GuestOnly() {
    const { isAuthenticated, isLoading } = useAuth();

    if (isLoading) {
        return <LoadingScreen />;
    }

    return isAuthenticated
        ? <RoleRedirect />
        : <Outlet />;
}

function ProtectedRoute({ role }) {
    const { user, isLoading } = useAuth();

    if (isLoading) {
        return <LoadingScreen />;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== role) {
        return <RoleRedirect />;
    }

    return <Outlet />;
}

function AppRoutes() {
    return (
        <Routes>
            <Route path="/" element={<RoleRedirect />} />

            {/* Authentication Routes */}
            <Route element={<GuestOnly />}>
                <Route element={<AuthLayout />}>
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route
                        path="/company-register"
                        element={<CompanyRegister />}
                    />
                </Route>
            </Route>

            {/* Admin Routes */}
            <Route element={<ProtectedRoute role="admin" />}>
                <Route path="/admin" element={<AdminLayout />}>
                    <Route path="dashboard" element={<AdminDashboard />} />
                    <Route path="products" element={<Products />} />
                    <Route path="stock" element={<Stock />} />
                    <Route path="suppliers" element={<Suppliers />} />
                    <Route
                        path="warehouse-users"
                        element={<WarehouseUsers />}
                    />
                    <Route path="purchases" element={<Purchases />} />
                    <Route path="sales" element={<Sales />} />
                    <Route path="alerts" element={<Alerts />} />
                    <Route path="transactions" element={<Transactions />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="settings" element={<Settings />} />
                </Route>
            </Route>

            {/* Warehouse Routes */}
            <Route element={<ProtectedRoute role="warehouse" />}>
                <Route path="/warehouse" element={<WarehouseLayout />}>
                    <Route path="dashboard" element={<WarehouseDashboard />} />
                    <Route path="products" element={<Products />} />
                    <Route path="stock" element={<Stock />} />
                    <Route path="suppliers" element={<Suppliers />} />
                    <Route path="purchases" element={<Purchases />} />
                    <Route path="sales" element={<Sales />} />
                    <Route path="alerts" element={<Alerts />} />
                    <Route path="transactions" element={<Transactions />} />
                    <Route path="settings" element={<Settings />} />
                </Route>
            </Route>

            {/* Unknown Routes */}
            <Route path="*" element={<RoleRedirect />} />
        </Routes>
    );
}

export default AppRoutes;
