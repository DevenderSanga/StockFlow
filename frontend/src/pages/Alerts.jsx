
import { useMemo, useState } from "react";
import {
  FiBell,
  FiAlertTriangle,
  FiAlertCircle,
  FiCheckCircle,
  FiSearch,
  FiCheck,
  FiX,
  FiPackage,
  FiClock,
  FiRefreshCw
} from "react-icons/fi";

import { useInventory } from "../context/InventoryContext";
import "../styles/alerts.css";

const formatDate = date => {
  if (!date) return "—";

  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};

function Alerts() {
  const {
    alerts = [],
    markAlertRead,
    markAllAlertsRead,
    dismissAlert
  } = useInventory();

  const [searchTerm, setSearchTerm] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");

  const unreadCount = alerts.filter(
    alert => alert.status === "Unread"
  ).length;

  const criticalCount = alerts.filter(
    alert =>
      alert.priority === "Critical" &&
      !["Resolved", "Dismissed"].includes(alert.status)
  ).length;

  const lowStockCount = alerts.filter(
    alert =>
      alert.type === "Low Stock" &&
      !["Resolved", "Dismissed"].includes(alert.status)
  ).length;

  const resolvedCount = alerts.filter(
    alert => alert.status === "Resolved"
  ).length;

  const filteredAlerts = useMemo(() => {
    return alerts.filter(alert => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        (alert.productName || "").toLowerCase().includes(search) ||
        (alert.sku || "").toLowerCase().includes(search) ||
        (alert.message || "").toLowerCase().includes(search) ||
        (alert.type || "").toLowerCase().includes(search);

      const matchesFilter =
        activeFilter === "All" ||
        alert.status === activeFilter ||
        (activeFilter === "Active" &&
          !["Resolved", "Dismissed"].includes(alert.status));

      return matchesSearch && matchesFilter;
    });
  }, [alerts, searchTerm, activeFilter]);

  const getPriorityClass = priority => {
    if (priority === "Critical") return "critical";
    return "warning";
  };

  const getStatusClass = status => {
    return (status || "Unread").toLowerCase();
  };

  const handleMarkRead = alert => {
    if (alert.status === "Unread") {
      markAlertRead(alert.id);
    }
  };

  const handleDismiss = alert => {
    if (alert.status !== "Resolved") {
      dismissAlert(alert.id);
    }
  };

  return (
    <div className="alerts-page">
      <div className="alerts-page-header">
        <div>
          <h1>Alerts Management</h1>
          <p>
            Monitor stock alerts and keep your inventory under control.
          </p>
        </div>

        <button
          className="alerts-refresh-btn"
          onClick={() => {
            setSearchTerm("");
            setActiveFilter("All");
          }}
          type="button"
        >
          <FiRefreshCw />
          Reset Filters
        </button>
      </div>

      <div className="alerts-summary-grid">
        <div className="alert-summary-card">
          <div className="alert-summary-icon blue">
            <FiBell />
          </div>
          <div>
            <span>Total Alerts</span>
            <h2>{alerts.length}</h2>
          </div>
        </div>

        <div className="alert-summary-card">
          <div className="alert-summary-icon orange">
            <FiAlertTriangle />
          </div>
          <div>
            <span>Unread Alerts</span>
            <h2>{unreadCount}</h2>
          </div>
        </div>

        <div className="alert-summary-card">
          <div className="alert-summary-icon red">
            <FiAlertCircle />
          </div>
          <div>
            <span>Critical Alerts</span>
            <h2>{criticalCount}</h2>
          </div>
        </div>

        <div className="alert-summary-card">
          <div className="alert-summary-icon green">
            <FiCheckCircle />
          </div>
          <div>
            <span>Resolved Alerts</span>
            <h2>{resolvedCount}</h2>
          </div>
        </div>
      </div>

      <div className="alerts-overview">
        <div className="alerts-overview-info">
          <div className="alerts-overview-icon">
            <FiPackage />
          </div>
          <div>
            <h3>Inventory Stock Overview</h3>
            <p>
              Products currently below their minimum stock level.
            </p>
          </div>
        </div>

        <div className="alerts-overview-count">
          <span>{lowStockCount}</span>
          <small>Low stock products</small>
        </div>
      </div>

      <div className="alerts-content-card">
        <div className="alerts-toolbar">
          <div className="alerts-search">
            <FiSearch />
            <input
              type="text"
              placeholder="Search product, SKU or alert..."
              value={searchTerm}
              onChange={event => setSearchTerm(event.target.value)}
            />
          </div>

          <button
            type="button"
            className="mark-all-read-btn"
            onClick={markAllAlertsRead}
            disabled={unreadCount === 0}
          >
            <FiCheck />
            Mark All as Read
          </button>
        </div>

        <div className="alerts-filters">
          {["All", "Active", "Unread", "Read", "Dismissed", "Resolved"].map(
            filter => (
              <button
                type="button"
                key={filter}
                className={
                  activeFilter === filter ? "active" : ""
                }
                onClick={() => setActiveFilter(filter)}
              >
                {filter}
                {filter === "Unread" && unreadCount > 0 && (
                  <span className="filter-count">{unreadCount}</span>
                )}
              </button>
            )
          )}
        </div>

        <div className="alerts-list">
          {filteredAlerts.length === 0 ? (
            <div className="alerts-empty">
              <div className="alerts-empty-icon">
                <FiCheckCircle />
              </div>
              <h3>No alerts found</h3>
              <p>
                {alerts.length === 0
                  ? "Your inventory currently has no stock alerts."
                  : "Try changing your search or filter."}
              </p>
            </div>
          ) : (
            filteredAlerts.map(alert => (
              <div
                className={`alert-item ${
                  alert.status === "Unread" ? "unread" : ""
                }`}
                key={alert.id}
              >
                <div
                  className={`alert-item-icon ${getPriorityClass(
                    alert.priority
                  )}`}
                >
                  {alert.priority === "Critical" ? (
                    <FiAlertCircle />
                  ) : (
                    <FiAlertTriangle />
                  )}
                </div>

                <div className="alert-item-main">
                  <div className="alert-item-heading">
                    <div>
                      <h3>{alert.productName}</h3>
                      <span className="alert-sku">
                        SKU: {alert.sku || "N/A"}
                      </span>
                    </div>

                    <div className="alert-badges">
                      <span
                        className={`priority-badge ${getPriorityClass(
                          alert.priority
                        )}`}
                      >
                        {alert.priority}
                      </span>

                      <span
                        className={`status-badge ${getStatusClass(
                          alert.status
                        )}`}
                      >
                        {alert.status}
                      </span>
                    </div>
                  </div>

                  <p className="alert-message">{alert.message}</p>

                  <div className="alert-item-details">
                    <span>
                      <FiPackage />
                      Current stock: <strong>{alert.quantity}</strong>
                    </span>

                    <span>
                      Minimum stock: <strong>{alert.minStock}</strong>
                    </span>

                    <span>
                      <FiClock />
                      {formatDate(alert.createdAt)}
                    </span>
                  </div>

                  {alert.status === "Resolved" && alert.resolvedAt && (
                    <p className="alert-resolved-date">
                      Resolved on {formatDate(alert.resolvedAt)}
                    </p>
                  )}

                  <div className="alert-item-actions">
                    {alert.status === "Unread" && (
                      <button
                        type="button"
                        className="alert-action-read"
                        onClick={() => handleMarkRead(alert)}
                      >
                        <FiCheck />
                        Mark as Read
                      </button>
                    )}

                    {!["Resolved", "Dismissed"].includes(alert.status) && (
                      <button
                        type="button"
                        className="alert-action-dismiss"
                        onClick={() => handleDismiss(alert)}
                      >
                        <FiX />
                        Dismiss
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="alerts-list-footer">
          Showing {filteredAlerts.length} of {alerts.length} alerts
        </div>
      </div>
    </div>
  );
}

export default Alerts;
