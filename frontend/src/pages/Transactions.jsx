
import { useMemo, useState } from "react";
import {
    FiRepeat,
    FiArrowDownCircle,
    FiArrowUpCircle,
    FiSearch,
    FiDownload,
    FiCalendar,
    FiPackage,
    FiUser,
    FiFileText
} from "react-icons/fi";

import { useInventory } from "../context/InventoryContext";
import "../styles/transactions.css";

const formatDate = value => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const getMovementType = type => {
    const value = String(type || "").toLowerCase();

    if (value.includes("in") || value.includes("purchase")) {
        return "Stock In";
    }

    if (value.includes("out") || value.includes("sale")) {
        return "Stock Out";
    }

    return type || "Adjustment";
};

const getMovementClass = type => {
    const movement = getMovementType(type);

    if (movement === "Stock In") return "stock-in";
    if (movement === "Stock Out") return "stock-out";

    return "adjustment";
};

function Transactions() {
    const { transactions = [] } = useInventory();

    const [searchTerm, setSearchTerm] = useState("");
    const [activeFilter, setActiveFilter] = useState("All");
    const [dateFilter, setDateFilter] = useState("All");

    const stockInTransactions = transactions.filter(
        transaction => getMovementType(transaction.type) === "Stock In"
    );

    const stockOutTransactions = transactions.filter(
        transaction => getMovementType(transaction.type) === "Stock Out"
    );

    const totalStockIn = stockInTransactions.reduce(
        (total, transaction) => total + Number(transaction.quantity || 0),
        0
    );

    const totalStockOut = stockOutTransactions.reduce(
        (total, transaction) => total + Number(transaction.quantity || 0),
        0
    );

    const filteredTransactions = useMemo(() => {
        const now = new Date();

        return transactions.filter(transaction => {
            const movement = getMovementType(transaction.type);
            const search = searchTerm.toLowerCase();

            const matchesSearch =
                String(transaction.productName || "").toLowerCase().includes(search) ||
                String(transaction.sku || "").toLowerCase().includes(search) ||
                String(transaction.reference || "").toLowerCase().includes(search) ||
                String(transaction.performedBy || "").toLowerCase().includes(search) ||
                String(transaction.type || "").toLowerCase().includes(search);

            const matchesType =
                activeFilter === "All" ||
                movement === activeFilter;

            const transactionDate = new Date(transaction.date);

            let matchesDate = true;

            if (!Number.isNaN(transactionDate.getTime())) {
                if (dateFilter === "Today") {
                    matchesDate =
                        transactionDate.toDateString() === now.toDateString();
                } else if (dateFilter === "This Month") {
                    matchesDate =
                        transactionDate.getMonth() === now.getMonth() &&
                        transactionDate.getFullYear() === now.getFullYear();
                } else if (dateFilter === "This Year") {
                    matchesDate =
                        transactionDate.getFullYear() === now.getFullYear();
                }
            } else if (dateFilter !== "All") {
                matchesDate = false;
            }

            return matchesSearch && matchesType && matchesDate;
        }).sort((a, b) => {
            return new Date(b.date || 0) - new Date(a.date || 0);
        });
    }, [transactions, searchTerm, activeFilter, dateFilter]);

    const exportTransactions = () => {
        const headers = [
            "Date",
            "Product",
            "SKU",
            "Movement",
            "Quantity",
            "Previous Stock",
            "New Stock",
            "Reference",
            "Performed By"
        ];

        const rows = filteredTransactions.map(transaction => [
            formatDate(transaction.date),
            transaction.productName || "",
            transaction.sku || "",
            getMovementType(transaction.type),
            transaction.quantity ?? "",
            transaction.previousQuantity ?? "",
            transaction.newQuantity ?? "",
            transaction.reference || "",
            transaction.performedBy || ""
        ]);

        const escapeCSV = value =>
            `"${String(value).replace(/"/g, '""')}"`;

        const csv = [
            headers.map(escapeCSV).join(","),
            ...rows.map(row => row.map(escapeCSV).join(","))
        ].join("\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "stockflow-transactions.csv";
        link.click();

        URL.revokeObjectURL(url);
    };

    return (
        <div className="transactions-page">
            <div className="transactions-header">
                <div>
                    <h1>Transaction History</h1>
                    <p>
                        Track every stock movement across your inventory.
                    </p>
                </div>

                <button
                    type="button"
                    className="transaction-export-btn"
                    onClick={exportTransactions}
                    disabled={filteredTransactions.length === 0}
                >
                    <FiDownload />
                    Export CSV
                </button>
            </div>

            <div className="transaction-summary-grid">
                <div className="transaction-summary-card">
                    <div className="transaction-summary-icon blue">
                        <FiRepeat />
                    </div>
                    <div>
                        <span>Total Transactions</span>
                        <h2>{transactions.length}</h2>
                    </div>
                </div>

                <div className="transaction-summary-card">
                    <div className="transaction-summary-icon green">
                        <FiArrowDownCircle />
                    </div>
                    <div>
                        <span>Stock In Quantity</span>
                        <h2>{totalStockIn.toLocaleString("en-IN")}</h2>
                    </div>
                </div>

                <div className="transaction-summary-card">
                    <div className="transaction-summary-icon red">
                        <FiArrowUpCircle />
                    </div>
                    <div>
                        <span>Stock Out Quantity</span>
                        <h2>{totalStockOut.toLocaleString("en-IN")}</h2>
                    </div>
                </div>

                <div className="transaction-summary-card">
                    <div className="transaction-summary-icon purple">
                        <FiPackage />
                    </div>
                    <div>
                        <span>Net Stock Movement</span>
                        <h2>
                            {(totalStockIn - totalStockOut).toLocaleString("en-IN")}
                        </h2>
                    </div>
                </div>
            </div>

            <div className="transactions-content-card">
                <div className="transactions-toolbar">
                    <div className="transaction-search">
                        <FiSearch />
                        <input
                            type="text"
                            placeholder="Search product, SKU, reference or user..."
                            value={searchTerm}
                            onChange={event => setSearchTerm(event.target.value)}
                        />
                    </div>

                    <div className="transaction-date-filter">
                        <FiCalendar />
                        <select
                            value={dateFilter}
                            onChange={event => setDateFilter(event.target.value)}
                        >
                            <option value="All">All Dates</option>
                            <option value="Today">Today</option>
                            <option value="This Month">This Month</option>
                            <option value="This Year">This Year</option>
                        </select>
                    </div>
                </div>

                <div className="transaction-tabs">
                    {["All", "Stock In", "Stock Out"].map(filter => (
                        <button
                            type="button"
                            key={filter}
                            className={activeFilter === filter ? "active" : ""}
                            onClick={() => setActiveFilter(filter)}
                        >
                            {filter}
                            <span>
                                {filter === "All"
                                    ? transactions.length
                                    : filter === "Stock In"
                                        ? stockInTransactions.length
                                        : stockOutTransactions.length}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="transactions-table-wrapper">
                    <table className="transactions-table">
                        <thead>
                            <tr>
                                <th>Transaction</th>
                                <th>Movement</th>
                                <th>Quantity</th>
                                <th>Stock Change</th>
                                <th>Reference</th>
                                <th>Performed By</th>
                                <th>Date & Time</th>
                            </tr>
                        </thead>

                        <tbody>
                            {filteredTransactions.length === 0 ? (
                                <tr>
                                    <td colSpan="7">
                                        <div className="transactions-empty">
                                            <FiFileText />
                                            <h3>No transactions found</h3>
                                            <p>
                                                Try changing your search or filters.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filteredTransactions.map(transaction => {
                                    const movement = getMovementType(transaction.type);
                                    const movementClass = getMovementClass(transaction.type);

                                    return (
                                        <tr key={transaction.id}>
                                            <td>
                                                <div className="transaction-product">
                                                    <div className="transaction-product-icon">
                                                        <FiPackage />
                                                    </div>

                                                    <div>
                                                        <strong>
                                                            {transaction.productName || "Unknown Product"}
                                                        </strong>
                                                        <small>
                                                            SKU: {transaction.sku || "N/A"}
                                                        </small>
                                                    </div>
                                                </div>
                                            </td>

                                            <td>
                                                <span className={`movement-badge ${movementClass}`}>
                                                    {movement === "Stock In" ? (
                                                        <FiArrowDownCircle />
                                                    ) : movement === "Stock Out" ? (
                                                        <FiArrowUpCircle />
                                                    ) : (
                                                        <FiRepeat />
                                                    )}
                                                    {movement}
                                                </span>
                                            </td>

                                            <td>
                                                <strong className={movementClass}>
                                                    {movement === "Stock In" ? "+" : movement === "Stock Out" ? "−" : ""}
                                                    {Number(transaction.quantity || 0).toLocaleString("en-IN")}
                                                </strong>
                                            </td>

                                            <td>
                                                <div className="stock-change">
                                                    <span>
                                                        {transaction.previousQuantity ?? "—"}
                                                    </span>
                                                    <span className="stock-change-arrow">→</span>
                                                    <strong>
                                                        {transaction.newQuantity ?? "—"}
                                                    </strong>
                                                </div>
                                            </td>

                                            <td>
                                                <span className="transaction-reference">
                                                    {transaction.reference || "—"}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="transaction-user">
                                                    <FiUser />
                                                    {transaction.performedBy || "System"}
                                                </span>
                                            </td>

                                            <td>
                                                <span className="transaction-date">
                                                    {formatDate(transaction.date)}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="transactions-footer">
                    Showing {filteredTransactions.length} of {transactions.length} transactions
                </div>
            </div>
        </div>
    );
}

export default Transactions;
