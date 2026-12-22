
import { useMemo, useState } from "react";

import {
  FiPlus,
  FiSearch,
  FiShoppingCart,
  FiPackage,
  FiTruck,
  FiDollarSign,
  FiEye,
  FiCheckCircle,
  FiXCircle,
  FiX,
  FiTrash2,
  FiCalendar
} from "react-icons/fi";

import { useInventory } from "../context/InventoryContext";
import { useAuth } from "../context/AuthContext";

import "../styles/purchases.css";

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

function Purchases() {
  const {
    products,
    suppliers,
    purchases,
    addPurchase,
    receivePurchase,
    cancelPurchase
  } = useInventory();

  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);

  const [form, setForm] = useState({
    supplierId: "",
    notes: "",
    items: [{ ...EMPTY_ITEM }]
  });

  const [error, setError] = useState("");

  const activeSuppliers = suppliers.filter(
    supplier => supplier.status === "Active"
  );

  const stats = useMemo(() => {
    const total = purchases.length;

    const pending = purchases.filter(
      item => item.status === "Pending"
    ).length;

    const received = purchases.filter(
      item => item.status === "Received"
    ).length;

    const totalValue = purchases
      .filter(item => item.status !== "Cancelled")
      .reduce(
        (sum, item) => sum + Number(item.totalAmount || 0),
        0
      );

    return {
      total,
      pending,
      received,
      totalValue
    };
  }, [purchases]);

  const filteredPurchases = useMemo(() => {
    return purchases.filter(purchase => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        purchase.purchaseNumber?.toLowerCase().includes(searchText) ||
        purchase.supplierName?.toLowerCase().includes(searchText) ||
        purchase.items?.some(item =>
          item.productName?.toLowerCase().includes(searchText)
        );

      const matchesStatus =
        statusFilter === "All" ||
        purchase.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [purchases, search, statusFilter]);

  const resetForm = () => {
    setForm({
      supplierId: "",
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

  const handleSupplierChange = value => {
    setForm(prev => ({
      ...prev,
      supplierId: value
    }));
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

  const getItemTotal = item =>
    Number(item.quantity || 0) *
    Number(item.unitPrice || 0);

  const grandTotal = form.items.reduce(
    (total, item) => total + getItemTotal(item),
    0
  );

  const handleSubmit = event => {
    event.preventDefault();
    setError("");

    if (!form.supplierId) {
      setError("Please select a supplier.");
      return;
    }

    if (!form.items.length) {
      setError("Please add at least one product.");
      return;
    }

    const productIds = form.items.map(item => item.productId);

    if (productIds.some(id => !id)) {
      setError("Please select a product for every item.");
      return;
    }

    if (new Set(productIds).size !== productIds.length) {
      setError(
        "The same product cannot be added more than once. Please combine its quantity."
      );
      return;
    }

    const result = addPurchase({
      supplierId: form.supplierId,
      items: form.items,
      notes: form.notes,
      createdBy: user?.name || "User"
    });

    if (!result.success) {
      setError(result.message);
      return;
    }

    closeModal();
  };

  const handleReceive = purchase => {
    const confirmed = window.confirm(
      `Receive purchase ${purchase.purchaseNumber}? Stock quantities will be updated automatically.`
    );

    if (!confirmed) return;

    const result = receivePurchase(
      purchase.id,
      user?.name || "User"
    );

    if (!result.success) {
      alert(result.message);
      return;
    }

    if (selectedPurchase?.id === purchase.id) {
      setSelectedPurchase({
        ...purchase,
        status: "Received",
        receivedBy: user?.name || "User",
        receivedAt: new Date().toISOString()
      });
    }

    alert("Purchase received successfully. Stock has been updated.");
  };

  const handleCancel = purchase => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel ${purchase.purchaseNumber}?`
    );

    if (!confirmed) return;

    const result = cancelPurchase(purchase.id);

    if (!result.success) {
      alert(result.message);
      return;
    }

    if (selectedPurchase?.id === purchase.id) {
      setSelectedPurchase({
        ...purchase,
        status: "Cancelled"
      });
    }
  };

  const getStatusClass = status => {
    if (status === "Received") return "received";
    if (status === "Cancelled") return "cancelled";

    return "pending";
  };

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

  return (
    <div className="page-container purchases-page">

      {/* Page Header */}
      <div className="page-header purchase-page-header">
        <div>
          <h1>Purchases Management</h1>
          <p>
            Create purchase orders and manage incoming inventory.
          </p>
        </div>

        {isAdmin && (
          <button
            className="purchase-primary-btn"
            onClick={openCreateModal}
            type="button"
          >
            <FiPlus />
            New Purchase
          </button>
        )}
      </div>

      {/* Statistics */}
      <div className="purchase-stats-grid">

        <div className="purchase-stat-card">
          <div className="purchase-stat-icon blue">
            <FiShoppingCart />
          </div>

          <div>
            <span>Total Purchases</span>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="purchase-stat-card">
          <div className="purchase-stat-icon orange">
            <FiCalendar />
          </div>

          <div>
            <span>Pending Orders</span>
            <h2>{stats.pending}</h2>
          </div>
        </div>

        <div className="purchase-stat-card">
          <div className="purchase-stat-icon green">
            <FiCheckCircle />
          </div>

          <div>
            <span>Received Orders</span>
            <h2>{stats.received}</h2>
          </div>
        </div>

        <div className="purchase-stat-card">
          <div className="purchase-stat-icon purple">
            <FiDollarSign />
          </div>

          <div>
            <span>Purchase Value</span>
            <h2>{formatCurrency(stats.totalValue)}</h2>
          </div>
        </div>

      </div>

      {/* Purchase History */}
      <div className="purchase-content-card">

        <div className="purchase-toolbar">

          <div>
            <h2>Purchase Orders</h2>
            <p>View and manage all purchase records.</p>
          </div>

          <div className="purchase-filters">

            <div className="purchase-search">
              <FiSearch />

              <input
                type="text"
                placeholder="Search purchase, supplier..."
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
              <option value="Received">Received</option>
              <option value="Cancelled">Cancelled</option>
            </select>

          </div>

        </div>

        <div className="purchase-table-wrapper">

          <table className="purchase-table">
            <thead>
              <tr>
                <th>Purchase ID</th>
                <th>Supplier</th>
                <th>Products</th>
                <th>Order Date</th>
                <th>Total Amount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>

              {filteredPurchases.length > 0 ? (
                filteredPurchases.map(purchase => (
                  <tr key={purchase.id}>

                    <td>
                      <strong className="purchase-number">
                        {purchase.purchaseNumber}
                      </strong>
                    </td>

                    <td>
                      <div className="purchase-supplier-cell">
                        <div className="purchase-mini-icon">
                          <FiTruck />
                        </div>

                        <span>{purchase.supplierName}</span>
                      </div>
                    </td>

                    <td>
                      <span className="purchase-product-count">
                        <FiPackage />
                        {purchase.items?.length || 0} items
                      </span>
                    </td>

                    <td>{formatDate(purchase.createdAt)}</td>

                    <td>
                      <strong>
                        {formatCurrency(purchase.totalAmount)}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`purchase-status ${getStatusClass(
                          purchase.status
                        )}`}
                      >
                        {purchase.status}
                      </span>
                    </td>

                    <td>
                      <div className="purchase-actions">

                        <button
                          type="button"
                          title="View details"
                          onClick={() =>
                            setSelectedPurchase(purchase)
                          }
                        >
                          <FiEye />
                        </button>

                        {isAdmin && purchase.status === "Pending" && (
                          <>
                            <button
                              type="button"
                              className="receive-action"
                              title="Receive purchase"
                              onClick={() =>
                                handleReceive(purchase)
                              }
                            >
                              <FiCheckCircle />
                            </button>

                            <button
                              type="button"
                              className="cancel-action"
                              title="Cancel purchase"
                              onClick={() =>
                                handleCancel(purchase)
                              }
                            >
                              <FiXCircle />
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
                    <div className="purchase-empty-state">
                      <FiShoppingCart />
                      <h3>No purchases found</h3>
                      <p>
                        Create a purchase order to get started.
                      </p>
                    </div>
                  </td>
                </tr>
              )}

            </tbody>
          </table>

        </div>

      </div>

      {/* CREATE PURCHASE MODAL */}
      {showModal && (
        <div className="purchase-modal-overlay">

          <div className="purchase-modal">

            <div className="purchase-modal-header">
              <div>
                <h2>Create Purchase Order</h2>
                <p>Add supplier and product details.</p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="purchase-close-btn"
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="purchase-modal-body">

                <div className="purchase-form-group">
                  <label>Supplier *</label>

                  <select
                    value={form.supplierId}
                    onChange={event =>
                      handleSupplierChange(event.target.value)
                    }
                    required
                  >
                    <option value="">Select Supplier</option>

                    {activeSuppliers.map(supplier => (
                      <option
                        key={supplier.id}
                        value={supplier.id}
                      >
                        {supplier.name}
                      </option>
                    ))}
                  </select>

                  {activeSuppliers.length === 0 && (
                    <small className="purchase-form-hint">
                      No active suppliers available. Add an active supplier first.
                    </small>
                  )}
                </div>

                <div className="purchase-items-heading">
                  <h3>Purchase Items</h3>

                  <button
                    type="button"
                    onClick={addItemRow}
                    className="purchase-add-item-btn"
                  >
                    <FiPlus />
                    Add Product
                  </button>
                </div>

                {form.items.map((item, index) => (
                  <div
                    className="purchase-item-row"
                    key={index}
                  >

                    <div className="purchase-form-group product-field">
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
                            {product.name} ({product.sku})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="purchase-form-group quantity-field">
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

                    <div className="purchase-form-group price-field">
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

                    <div className="purchase-item-total">
                      <label>Total</label>
                      <strong>
                        {formatCurrency(getItemTotal(item))}
                      </strong>
                    </div>

                    {form.items.length > 1 && (
                      <button
                        type="button"
                        className="purchase-remove-item"
                        title="Remove item"
                        onClick={() => removeItemRow(index)}
                      >
                        <FiTrash2 />
                      </button>
                    )}

                  </div>
                ))}

                <div className="purchase-form-group">
                  <label>Notes</label>

                  <textarea
                    rows="3"
                    placeholder="Add purchase notes (optional)"
                    value={form.notes}
                    onChange={event =>
                      setForm(prev => ({
                        ...prev,
                        notes: event.target.value
                      }))
                    }
                  />
                </div>

                <div className="purchase-total-box">
                  <span>Grand Total</span>
                  <strong>{formatCurrency(grandTotal)}</strong>
                </div>

                {error && (
                  <div className="purchase-error">
                    {error}
                  </div>
                )}

              </div>

              <div className="purchase-modal-footer">

                <button
                  type="button"
                  className="purchase-secondary-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="purchase-primary-btn"
                  disabled={activeSuppliers.length === 0}
                >
                  <FiPlus />
                  Create Purchase
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* PURCHASE DETAILS MODAL */}
      {selectedPurchase && (
        <div
          className="purchase-modal-overlay"
          onClick={() => setSelectedPurchase(null)}
        >

          <div
            className="purchase-modal purchase-details-modal"
            onClick={event => event.stopPropagation()}
          >

            <div className="purchase-modal-header">
              <div>
                <h2>Purchase Details</h2>
                <p>{selectedPurchase.purchaseNumber}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedPurchase(null)}
                className="purchase-close-btn"
              >
                <FiX />
              </button>
            </div>

            <div className="purchase-modal-body">

              <div className="purchase-details-grid">

                <div>
                  <span>Supplier</span>
                  <strong>{selectedPurchase.supplierName}</strong>
                </div>

                <div>
                  <span>Purchase Date</span>
                  <strong>
                    {formatDate(selectedPurchase.createdAt)}
                  </strong>
                </div>

                <div>
                  <span>Created By</span>
                  <strong>{selectedPurchase.createdBy}</strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong>
                    <span
                      className={`purchase-status ${getStatusClass(
                        selectedPurchase.status
                      )}`}
                    >
                      {selectedPurchase.status}
                    </span>
                  </strong>
                </div>

                {selectedPurchase.receivedAt && (
                  <>
                    <div>
                      <span>Received Date</span>
                      <strong>
                        {formatDate(selectedPurchase.receivedAt)}
                      </strong>
                    </div>

                    <div>
                      <span>Received By</span>
                      <strong>{selectedPurchase.receivedBy || "-"}</strong>
                    </div>
                  </>
                )}

              </div>

              <h3 className="purchase-details-heading">
                Product Details
              </h3>

              <div className="purchase-table-wrapper">
                <table className="purchase-table details-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Unit Price</th>
                      <th>Total</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedPurchase.items.map((item, index) => (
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

              <div className="purchase-total-box">
                <span>Grand Total</span>
                <strong>
                  {formatCurrency(selectedPurchase.totalAmount)}
                </strong>
              </div>

              {selectedPurchase.notes && (
                <div className="purchase-notes">
                  <strong>Notes</strong>
                  <p>{selectedPurchase.notes}</p>
                </div>
              )}

            </div>

            <div className="purchase-modal-footer">

              <button
                type="button"
                className="purchase-secondary-btn"
                onClick={() => setSelectedPurchase(null)}
              >
                Close
              </button>

              {isAdmin && selectedPurchase.status === "Pending" && (
                <>
                  <button
                    type="button"
                    className="purchase-secondary-btn danger-btn"
                    onClick={() => handleCancel(selectedPurchase)}
                  >
                    Cancel Order
                  </button>

                  <button
                    type="button"
                    className="purchase-primary-btn"
                    onClick={() => handleReceive(selectedPurchase)}
                  >
                    <FiCheckCircle />
                    Receive Purchase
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

export default Purchases;
