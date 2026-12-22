
import { useMemo, useState } from "react";

import {
    FiPlus,
    FiSearch,
    FiShoppingBag,
    FiDollarSign,
    FiCheckCircle,
    FiClock,
    FiEye,
    FiX,
    FiTrash2,
    FiPackage
} from "react-icons/fi";

import { useInventory } from "../context/InventoryContext";
import { useAuth } from "../context/AuthContext";

import "../styles/sales.css";

const EMPTY_ITEM = {
    productId: "",
    quantity: 1,
    unitPrice: ""
};

const formatCurrency = amount =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(amount || 0));

const formatDate = date => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
};

function Sales() {
    const {
        products,
        sales,
        addSale,
        completeSale,
        cancelSale
    } = useInventory();

    const { user } = useAuth();

    const isAdmin = user?.role === "admin";

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    const [showModal, setShowModal] = useState(false);
    const [selectedSale, setSelectedSale] = useState(null);

    const [form, setForm] = useState({
        customerName: "",
        customerEmail: "",
        customerPhone: "",
        notes: "",
        items: [{ ...EMPTY_ITEM }]
    });

    const [error, setError] = useState("");

    // Statistics
    const stats = useMemo(() => {
        const total = sales.length;

        const pending = sales.filter(
            sale => sale.status === "Pending"
        ).length;

        const completed = sales.filter(
            sale => sale.status === "Completed"
        ).length;

        const totalRevenue = sales
            .filter(sale => sale.status === "Completed")
            .reduce(
                (sum, sale) => sum + Number(sale.totalAmount || 0),
                0
            );

        return {
            total,
            pending,
            completed,
            totalRevenue
        };
    }, [sales]);

    // Search and filter
    const filteredSales = useMemo(() => {
        return sales.filter(sale => {
            const searchText = search.toLowerCase();

            const matchesSearch =
                sale.salesNumber?.toLowerCase().includes(searchText) ||
                sale.customerName?.toLowerCase().includes(searchText) ||
                sale.items?.some(item =>
                    item.productName?.toLowerCase().includes(searchText)
                );

            const matchesStatus =
                statusFilter === "All" ||
                sale.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [sales, search, statusFilter]);

    // Form helpers
    const resetForm = () => {
        setForm({
            customerName: "",
            customerEmail: "",
            customerPhone: "",
            notes: "",
            items: [{ ...EMPTY_ITEM }]
        });

        setError("");
    };

    const openCreateModal = () => {
        resetForm();
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        resetForm();
    };

    const handleItemChange = (index, field, value) => {
        setForm(prev => ({
            ...prev,
            items: prev.items.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, [field]: value }
                    : item
            )
        }));
    };

    const handleProductChange = (index, productId) => {
        const product = products.find(
            item => item.id === productId
        );

        handleItemChange(index, "productId", productId);

        handleItemChange(
            index,
            "unitPrice",
            product ? String(product.price || 0) : ""
        );
    };

    const addItemRow = () => {
        setForm(prev => ({
            ...prev,
            items: [...prev.items, { ...EMPTY_ITEM }]
        }));
    };

    const removeItemRow = index => {
        setForm(prev => ({
            ...prev,
            items: prev.items.filter(
                (_, itemIndex) => itemIndex !== index
            )
        }));
    };

    const getItemTotal = item =>
        Number(item.quantity || 0) *
        Number(item.unitPrice || 0);

    const grandTotal = form.items.reduce(
        (total, item) => total + getItemTotal(item),
        0
    );

    const getAvailableProducts = currentProductId => {
        const selectedIds = form.items
            .map(item => item.productId)
            .filter(Boolean);

        return products.filter(
            product =>
                product.id === currentProductId ||
                !selectedIds.includes(product.id)
        );
    };

    // Create sale
    const handleSubmit = event => {
        event.preventDefault();
        setError("");

        if (!form.customerName.trim()) {
            setError("Please enter the customer name.");
            return;
        }

        if (!form.items.length) {
            setError("Please add at least one product.");
            return;
        }

        if (form.items.some(item => !item.productId)) {
            setError("Please select a product for every item.");
            return;
        }

        if (
            new Set(form.items.map(item => item.productId)).size !==
            form.items.length
        ) {
            setError(
                "The same product cannot be added more than once. Please combine its quantity."
            );
            return;
        }

        const result = addSale({
            customerName: form.customerName,
            customerEmail: form.customerEmail,
            customerPhone: form.customerPhone,
            notes: form.notes,
            items: form.items,
            createdBy: user?.name || "User"
        });

        if (!result.success) {
            setError(result.message);
            return;
        }

        closeModal();
    };

    // Complete sale
    const handleComplete = sale => {
        const confirmed = window.confirm(
            `Complete ${sale.salesNumber}? The required stock will be deducted.`
        );

        if (!confirmed) return;

        const result = completeSale(
            sale.id,
            user?.name || "User"
        );

        if (!result.success) {
            alert(result.message);
            return;
        }

        if (selectedSale?.id === sale.id) {
            setSelectedSale({
                ...sale,
                status: "Completed",
                completedBy: user?.name || "User",
                completedAt: new Date().toISOString()
            });
        }

        alert("Sale completed successfully. Stock has been updated.");
    };

    // Cancel sale
    const handleCancel = sale => {
        const confirmed = window.confirm(
            `Are you sure you want to cancel ${sale.salesNumber}?`
        );

        if (!confirmed) return;

        const result = cancelSale(sale.id);

        if (!result.success) {
            alert(result.message);
            return;
        }

        if (selectedSale?.id === sale.id) {
            setSelectedSale({
                ...sale,
                status: "Cancelled"
            });
        }
    };

    const getStatusClass = status => {
        if (status === "Completed") return "completed";
        if (status === "Cancelled") return "cancelled";

        return "pending";
    };

    return (
        <div className="page-container sales-page">

            {/* Page Header */}
            <div className="page-header sales-page-header">
                <div>
                    <h1>Sales Management</h1>
                    <p>
                        Manage customer orders and track outgoing sales.
                    </p>
                </div>

                {isAdmin && (
                    <button
                        type="button"
                        className="sales-primary-btn"
                        onClick={openCreateModal}
                    >
                        <FiPlus />
                        New Sale
                    </button>
                )}
            </div>

            {/* Statistics */}
            <div className="sales-stats-grid">

                <div className="sales-stat-card">
                    <div className="sales-stat-icon blue">
                        <FiShoppingBag />
                    </div>
                    <div>
                        <span>Total Sales</span>
                        <h2>{stats.total}</h2>
                    </div>
                </div>

                <div className="sales-stat-card">
                    <div className="sales-stat-icon orange">
                        <FiClock />
                    </div>
                    <div>
                        <span>Pending Sales</span>
                        <h2>{stats.pending}</h2>
                    </div>
                </div>

                <div className="sales-stat-card">
                    <div className="sales-stat-icon green">
                        <FiCheckCircle />
                    </div>
                    <div>
                        <span>Completed Sales</span>
                        <h2>{stats.completed}</h2>
                    </div>
                </div>

                <div className="sales-stat-card">
                    <div className="sales-stat-icon purple">
                        <FiDollarSign />
                    </div>
                    <div>
                        <span>Total Revenue</span>
                        <h2>{formatCurrency(stats.totalRevenue)}</h2>
                    </div>
                </div>

            </div>

            {/* Sales History */}
            <div className="sales-content-card">

                <div className="sales-toolbar">

                    <div>
                        <h2>Sales Orders</h2>
                        <p>View and manage all customer sales.</p>
                    </div>

                    <div className="sales-filters">

                        <div className="sales-search">
                            <FiSearch />

                            <input
                                type="text"
                                placeholder="Search sales, customer..."
                                value={search}
                                onChange={event =>
                                    setSearch(event.target.value)
                                }
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={event =>
                                setStatusFilter(event.target.value)
                            }
                        >
                            <option value="All">All Status</option>
                            <option value="Pending">Pending</option>
                            <option value="Completed">Completed</option>
                            <option value="Cancelled">Cancelled</option>
                        </select>

                    </div>

                </div>

                <div className="sales-table-wrapper">

                    <table className="sales-table">
                        <thead>
                            <tr>
                                <th>Sales ID</th>
                                <th>Customer</th>
                                <th>Products</th>
                                <th>Order Date</th>
                                <th>Total Amount</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>

                            {filteredSales.length > 0 ? (
                                filteredSales.map(sale => (
                                    <tr key={sale.id}>

                                        <td>
                                            <strong className="sales-number">
                                                {sale.salesNumber}
                                            </strong>
                                        </td>

                                        <td>
                                            <div className="sales-customer-cell">
                                                <div className="sales-avatar">
                                                    {sale.customerName?.charAt(0)?.toUpperCase() || "C"}
                                                </div>

                                                <div>
                                                    <strong>{sale.customerName}</strong>
                                                    <span>{sale.customerEmail || "No email"}</span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="sales-product-count">
                                                <FiPackage />
                                                {sale.items?.length || 0} items
                                            </span>
                                        </td>

                                        <td>{formatDate(sale.createdAt)}</td>

                                        <td>
                                            <strong>
                                                {formatCurrency(sale.totalAmount)}
                                            </strong>
                                        </td>

                                        <td>
                                            <span
                                                className={`sales-status ${getStatusClass(
                                                    sale.status
                                                )}`}
                                            >
                                                {sale.status}
                                            </span>
                                        </td>

                                        <td>
                                            <div className="sales-actions">

                                                <button
                                                    type="button"
                                                    title="View details"
                                                    onClick={() => setSelectedSale(sale)}
                                                >
                                                    <FiEye />
                                                </button>

                                                {isAdmin && sale.status === "Pending" && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            className="complete-action"
                                                            title="Complete sale"
                                                            onClick={() => handleComplete(sale)}
                                                        >
                                                            <FiCheckCircle />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            className="cancel-action"
                                                            title="Cancel sale"
                                                            onClick={() => handleCancel(sale)}
                                                        >
                                                            <FiX />
                                                        </button>
                                                    </>
                                                )}

                                            </div>
                                        </td>

                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan="7">
                                        <div className="sales-empty-state">
                                            <FiShoppingBag />
                                            <h3>No sales found</h3>
                                            <p>
                                                Create a new sale to get started.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}

                        </tbody>
                    </table>

                </div>

            </div>

            {/* CREATE SALE MODAL */}
            {showModal && (
                <div className="sales-modal-overlay">

                    <div className="sales-modal">

                        <div className="sales-modal-header">
                            <div>
                                <h2>Create Sales Order</h2>
                                <p>Enter customer and product details.</p>
                            </div>

                            <button
                                type="button"
                                onClick={closeModal}
                                className="sales-close-btn"
                            >
                                <FiX />
                            </button>
                        </div>

                        <form className="sales-modal-form" onSubmit={handleSubmit}>

                            <div className="sales-modal-body">

                                <h3 className="sales-section-heading">
                                    Customer Information
                                </h3>

                                <div className="sales-customer-form-grid">

                                    <div className="sales-form-group">
                                        <label>Customer Name *</label>

                                        <input
                                            type="text"
                                            placeholder="Enter customer name"
                                            value={form.customerName}
                                            onChange={event =>
                                                setForm(prev => ({
                                                    ...prev,
                                                    customerName: event.target.value
                                                }))
                                            }
                                            required
                                        />
                                    </div>

                                    <div className="sales-form-group">
                                        <label>Email Address</label>

                                        <input
                                            type="email"
                                            placeholder="customer@example.com"
                                            value={form.customerEmail}
                                            onChange={event =>
                                                setForm(prev => ({
                                                    ...prev,
                                                    customerEmail: event.target.value
                                                }))
                                            }
                                        />
                                    </div>

                                    <div className="sales-form-group">
                                        <label>Phone Number</label>

                                        <input
                                            type="tel"
                                            placeholder="Enter phone number"
                                            value={form.customerPhone}
                                            onChange={event =>
                                                setForm(prev => ({
                                                    ...prev,
                                                    customerPhone: event.target.value
                                                }))
                                            }
                                        />
                                    </div>

                                </div>

                                <div className="sales-items-heading">
                                    <h3>Sales Items</h3>

                                    <button
                                        type="button"
                                        onClick={addItemRow}
                                        className="sales-add-item-btn"
                                    >
                                        <FiPlus />
                                        Add Product
                                    </button>
                                </div>

                                {form.items.map((item, index) => (
                                    <div
                                        className="sales-item-row"
                                        key={index}
                                    >

                                        <div className="sales-form-group product-field">
                                            <label>Product *</label>

                                            <select
                                                value={item.productId}
                                                onChange={event =>
                                                    handleProductChange(
                                                        index,
                                                        event.target.value
                                                    )
                                                }
                                                required
                                            >
                                                <option value="">Select Product</option>

                                                {getAvailableProducts(item.productId).map(product => (
                                                    <option
                                                        key={product.id}
                                                        value={product.id}
                                                    >
                                                        {product.name} ({product.sku}) — Stock: {product.quantity}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="sales-form-group quantity-field">
                                            <label>Quantity *</label>

                                            <input
                                                type="number"
                                                min="1"
                                                step="1"
                                                value={item.quantity}
                                                onChange={event =>
                                                    handleItemChange(
                                                        index,
                                                        "quantity",
                                                        event.target.value
                                                    )
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="sales-form-group price-field">
                                            <label>Unit Price *</label>

                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={item.unitPrice}
                                                onChange={event =>
                                                    handleItemChange(
                                                        index,
                                                        "unitPrice",
                                                        event.target.value
                                                    )
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="sales-item-total">
                                            <label>Total</label>

                                            <strong>
                                                {formatCurrency(getItemTotal(item))}
                                            </strong>
                                        </div>

                                        {form.items.length > 1 && (
                                            <button
                                                type="button"
                                                className="sales-remove-item"
                                                title="Remove item"
                                                onClick={() => removeItemRow(index)}
                                            >
                                                <FiTrash2 />
                                            </button>
                                        )}

                                    </div>
                                ))}

                                <div className="sales-form-group">
                                    <label>Notes</label>

                                    <textarea
                                        rows="3"
                                        placeholder="Add sales notes (optional)"
                                        value={form.notes}
                                        onChange={event =>
                                            setForm(prev => ({
                                                ...prev,
                                                notes: event.target.value
                                            }))
                                        }
                                    />
                                </div>

                                <div className="sales-total-box">
                                    <span>Grand Total</span>
                                    <strong>{formatCurrency(grandTotal)}</strong>
                                </div>

                                {error && (
                                    <div className="sales-error">
                                        {error}
                                    </div>
                                )}

                            </div>

                            <div className="sales-modal-footer">

                                <button
                                    type="button"
                                    className="sales-secondary-btn"
                                    onClick={closeModal}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="sales-primary-btn"
                                    disabled={products.length === 0}
                                >
                                    <FiPlus />
                                    Create Sale
                                </button>

                            </div>

                        </form>

                    </div>

                </div>
            )}

            {/* SALE DETAILS MODAL */}
            {selectedSale && (
                <div
                    className="sales-modal-overlay"
                    onClick={() => setSelectedSale(null)}
                >

                    <div
                        className="sales-modal sales-details-modal"
                        onClick={event => event.stopPropagation()}
                    >

                        <div className="sales-modal-header">
                            <div>
                                <h2>Sales Details</h2>
                                <p>{selectedSale.salesNumber}</p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setSelectedSale(null)}
                                className="sales-close-btn"
                            >
                                <FiX />
                            </button>
                        </div>

                        <div className="sales-modal-body">

                            <div className="sales-details-grid">

                                <div>
                                    <span>Customer Name</span>
                                    <strong>{selectedSale.customerName}</strong>
                                </div>

                                <div>
                                    <span>Phone Number</span>
                                    <strong>{selectedSale.customerPhone || "-"}</strong>
                                </div>

                                <div>
                                    <span>Email Address</span>
                                    <strong>{selectedSale.customerEmail || "-"}</strong>
                                </div>

                                <div>
                                    <span>Order Date</span>
                                    <strong>{formatDate(selectedSale.createdAt)}</strong>
                                </div>

                                <div>
                                    <span>Created By</span>
                                    <strong>{selectedSale.createdBy}</strong>
                                </div>

                                <div>
                                    <span>Status</span>
                                    <strong>
                                        <span
                                            className={`sales-status ${getStatusClass(
                                                selectedSale.status
                                            )}`}
                                        >
                                            {selectedSale.status}
                                        </span>
                                    </strong>
                                </div>

                                {selectedSale.completedAt && (
                                    <>
                                        <div>
                                            <span>Completed Date</span>
                                            <strong>{formatDate(selectedSale.completedAt)}</strong>
                                        </div>

                                        <div>
                                            <span>Completed By</span>
                                            <strong>{selectedSale.completedBy || "-"}</strong>
                                        </div>
                                    </>
                                )}

                            </div>

                            <h3 className="sales-section-heading">
                                Product Details
                            </h3>

                            <div className="sales-table-wrapper">
                                <table className="sales-table sales-details-table">
                                    <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th>Quantity</th>
                                            <th>Unit Price</th>
                                            <th>Total</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {selectedSale.items.map((item, index) => (
                                            <tr key={`${item.productId}-${index}`}>
                                                <td>{item.productName}</td>
                                                <td>{item.quantity}</td>
                                                <td>{formatCurrency(item.unitPrice)}</td>
                                                <td>{formatCurrency(item.total)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="sales-total-box">
                                <span>Grand Total</span>
                                <strong>
                                    {formatCurrency(selectedSale.totalAmount)}
                                </strong>
                            </div>

                            {selectedSale.notes && (
                                <div className="sales-notes">
                                    <strong>Notes</strong>
                                    <p>{selectedSale.notes}</p>
                                </div>
                            )}

                        </div>

                        <div className="sales-modal-footer">

                            <button
                                type="button"
                                className="sales-secondary-btn"
                                onClick={() => setSelectedSale(null)}
                            >
                                Close
                            </button>

                            {isAdmin && selectedSale.status === "Pending" && (
                                <>
                                    <button
                                        type="button"
                                        className="sales-secondary-btn danger-btn"
                                        onClick={() => handleCancel(selectedSale)}
                                    >
                                        Cancel Sale
                                    </button>

                                    <button
                                        type="button"
                                        className="sales-primary-btn"
                                        onClick={() => handleComplete(selectedSale)}
                                    >
                                        <FiCheckCircle />
                                        Complete Sale
                                    </button>
                                </>
                            )}

                        </div>

                    </div>

                </div>
            )}

        </div>
    );
}

export default Sales;
