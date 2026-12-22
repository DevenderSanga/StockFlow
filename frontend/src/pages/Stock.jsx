
import { useMemo, useState } from "react";

import {
  FiPlus,
  FiSearch,
  FiPackage,
  FiX,
  FiAlertTriangle,
  FiArrowDownCircle,
  FiArrowUpCircle,
  FiActivity
} from "react-icons/fi";

import { useInventory } from "../context/InventoryContext";
import { useAuth } from "../context/AuthContext";
import "../styles/stock.css";

const EMPTY_FORM = {
  productId: "",
  type: "Stock In",
  quantity: "",
  reference: "",
  note: ""
};

const formatCurrency = value =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));

const getStockStatus = product => {
  const quantity = Number(product.quantity || 0);
  const minimum = Number(product.minStock || 0);

  if (quantity === 0) return "Out of Stock";
  if (quantity <= minimum) return "Low Stock";
  return "In Stock";
};

function Stock() {
  const {
    products,
    transactions,
    adjustStock,
    totalStock,
    lowStockProducts,
    stockValue
  } = useInventory();

  const { user } = useAuth();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [movementFilter, setMovementFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const outOfStockCount = products.filter(
    product => Number(product.quantity || 0) === 0
  ).length;

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        product.name?.toLowerCase().includes(searchText) ||
        product.sku?.toLowerCase().includes(searchText) ||
        product.category?.toLowerCase().includes(searchText);

      const status = getStockStatus(product);
      const matchesStatus =
        statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [products, search, statusFilter]);

  const filteredTransactions = useMemo(() => {
    return (transactions || [])
      .filter(item => {
        const matchesType =
          movementFilter === "All" || item.type === movementFilter;

        const searchText = search.toLowerCase();

        const matchesSearch =
          !searchText ||
          item.productName?.toLowerCase().includes(searchText) ||
          item.sku?.toLowerCase().includes(searchText) ||
          item.reference?.toLowerCase().includes(searchText);

        return matchesType && matchesSearch;
      })
      .slice(0, 10);
  }, [transactions, movementFilter, search]);

  const openModal = type => {
    setForm({
      ...EMPTY_FORM,
      type,
      productId: products[0]?.id || ""
    });
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setForm(EMPTY_FORM);
    setError("");
  };

  const handleChange = event => {
    const { name, value } = event.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = event => {
    event.preventDefault();
    setError("");
    setSuccess("");

    const result = adjustStock({
      ...form,
      quantity: Number(form.quantity),
      performedBy: user?.name || user?.email || "User"
    });

    if (!result.success) {
      setError(result.message);
      return;
    }

    setSuccess(
      `${form.type} recorded successfully. New stock: ${result.movement.newQuantity} units.`
    );

    setForm(EMPTY_FORM);
    setShowModal(false);
  };

  const formatDate = date => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  return (
    <div className="stock-page">
      <div className="stock-page-header">
        <div>
          <h1>Stock Management</h1>
          <p>Monitor stock levels and manage warehouse movements.</p>
        </div>

        <div className="stock-header-actions">
          <button
            className="stock-btn stock-in-btn"
            onClick={() => openModal("Stock In")}
            type="button"
          >
            <FiArrowDownCircle />
            Stock In
          </button>

          <button
            className="stock-btn stock-out-btn"
            onClick={() => openModal("Stock Out")}
            type="button"
          >
            <FiArrowUpCircle />
            Stock Out
          </button>
        </div>
      </div>

      {success && (
        <div className="stock-success-message">
          {success}
          <button type="button" onClick={() => setSuccess("")}>
            <FiX />
          </button>
        </div>
      )}

      <div className="stock-stats-grid">
        <div className="stock-stat-card">
          <div className="stock-stat-icon blue">
            <FiPackage />
          </div>
          <div>
            <span>Total Units in Stock</span>
            <h2>{totalStock.toLocaleString("en-IN")}</h2>
          </div>
        </div>

        <div className="stock-stat-card">
          <div className="stock-stat-icon orange">
            <FiAlertTriangle />
          </div>
          <div>
            <span>Low Stock Products</span>
            <h2>{lowStockProducts.length}</h2>
          </div>
        </div>

        <div className="stock-stat-card">
          <div className="stock-stat-icon red">
            <FiActivity />
          </div>
          <div>
            <span>Out of Stock</span>
            <h2>{outOfStockCount}</h2>
          </div>
        </div>

        <div className="stock-stat-card">
          <div className="stock-stat-icon green">
            <FiPackage />
          </div>
          <div>
            <span>Total Stock Value</span>
            <h2>{formatCurrency(stockValue)}</h2>
          </div>
        </div>
      </div>

      <section className="stock-section">
        <div className="stock-section-heading">
          <div>
            <h2>Current Stock Levels</h2>
            <p>View and monitor available product quantities.</p>
          </div>
          <span className="stock-count">{filteredProducts.length} products</span>
        </div>

        <div className="stock-toolbar">
          <div className="stock-search">
            <FiSearch />
            <input
              type="text"
              placeholder="Search product, SKU or category..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
            aria-label="Filter stock status"
          >
            <option value="All">All Stock Status</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        <div className="stock-table-wrapper">
          <table className="stock-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Available Qty</th>
                <th>Minimum Stock</th>
                <th>Stock Status</th>
                <th>Stock Value</th>
              </tr>
            </thead>

            <tbody>
              {filteredProducts.length > 0 ? (
                filteredProducts.map(product => {
                  const status = getStockStatus(product);

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="stock-product-name">
                          <div className="stock-product-icon">
                            <FiPackage />
                          </div>
                          <strong>{product.name}</strong>
                        </div>
                      </td>
                      <td>{product.sku}</td>
                      <td>{product.category}</td>
                      <td>
                        <strong>{product.quantity}</strong>
                        <span className="stock-unit"> units</span>
                      </td>
                      <td>{product.minStock}</td>
                      <td>
                        <span
                          className={`stock-status-badge ${status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td>
                        {formatCurrency(
                          Number(product.quantity || 0) *
                          Number(product.price || 0)
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="stock-empty">
                    No products found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stock-section">
        <div className="stock-section-heading">
          <div>
            <h2>Recent Stock Movements</h2>
            <p>Track the latest stock additions and removals.</p>
          </div>
        </div>

        <div className="stock-toolbar">
          <div className="stock-search">
            <FiSearch />
            <input
              type="text"
              placeholder="Search movement history..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={movementFilter}
            onChange={event => setMovementFilter(event.target.value)}
            aria-label="Filter movement type"
          >
            <option value="All">All Movements</option>
            <option value="Stock In">Stock In</option>
            <option value="Stock Out">Stock Out</option>
          </select>
        </div>

        <div className="stock-table-wrapper">
          <table className="stock-table movement-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Movement</th>
                <th>Quantity</th>
                <th>Previous Stock</th>
                <th>New Stock</th>
                <th>Reference</th>
                <th>Performed By</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {filteredTransactions.length > 0 ? (
                filteredTransactions.map((item, index) => (
                  <tr key={item.id || index}>
                    <td>
                      <strong>
                        {item.productName || item.product || "Product"}
                      </strong>
                      {item.sku && (
                        <span className="stock-table-subtext">
                          {item.sku}
                        </span>
                      )}
                    </td>
                    <td>
                      <span
                        className={`movement-badge ${
                          item.type === "Stock In" ? "in" : "out"
                        }`}
                      >
                        {item.type === "Stock In" ? (
                          <FiArrowDownCircle />
                        ) : (
                          <FiArrowUpCircle />
                        )}
                        {item.type || "Movement"}
                      </span>
                    </td>
                    <td>{item.quantity ?? "—"}</td>
                    <td>{item.previousQuantity ?? "—"}</td>
                    <td>{item.newQuantity ?? "—"}</td>
                    <td>{item.reference || "—"}</td>
                    <td>{item.performedBy || "—"}</td>
                    <td>{formatDate(item.date || item.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="stock-empty">
                    No stock movements recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showModal && (
        <div className="stock-modal-overlay" onClick={closeModal}>
          <div
            className="stock-modal"
            onClick={event => event.stopPropagation()}
          >
            <div className="stock-modal-header">
              <div>
                <h2>{form.type === "Stock In" ? "Add Stock" : "Remove Stock"}</h2>
                <p>
                  {form.type === "Stock In"
                    ? "Record incoming products into your warehouse."
                    : "Record products leaving your warehouse."}
                </p>
              </div>

              <button
                type="button"
                className="stock-modal-close"
                onClick={closeModal}
                aria-label="Close"
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="stock-form-group">
                <label>Movement Type</label>
                <div className="stock-type-switch">
                  <button
                    type="button"
                    className={form.type === "Stock In" ? "active in" : ""}
                    onClick={() =>
                      setForm(prev => ({ ...prev, type: "Stock In" }))
                    }
                  >
                    <FiArrowDownCircle /> Stock In
                  </button>

                  <button
                    type="button"
                    className={form.type === "Stock Out" ? "active out" : ""}
                    onClick={() =>
                      setForm(prev => ({ ...prev, type: "Stock Out" }))
                    }
                  >
                    <FiArrowUpCircle /> Stock Out
                  </button>
                </div>
              </div>

              <div className="stock-form-group">
                <label htmlFor="stock-product">Select Product *</label>
                <select
                  id="stock-product"
                  name="productId"
                  value={form.productId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose a product</option>
                  {products.map(product => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.sku}) — Available: {product.quantity}
                    </option>
                  ))}
                </select>
              </div>

              <div className="stock-form-group">
                <label htmlFor="stock-quantity">Quantity *</label>
                <input
                  id="stock-quantity"
                  name="quantity"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Enter quantity"
                  value={form.quantity}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="stock-form-group">
                <label htmlFor="stock-reference">Reference Number</label>
                <input
                  id="stock-reference"
                  name="reference"
                  type="text"
                  placeholder="e.g. PO-1001 or INV-1001"
                  value={form.reference}
                  onChange={handleChange}
                />
              </div>

              <div className="stock-form-group">
                <label htmlFor="stock-note">Notes</label>
                <textarea
                  id="stock-note"
                  name="note"
                  rows="3"
                  placeholder="Add any additional details..."
                  value={form.note}
                  onChange={handleChange}
                />
              </div>

              {error && <div className="stock-form-error">{error}</div>}

              <div className="stock-modal-actions">
                <button
                  type="button"
                  className="stock-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className={`stock-submit-btn ${
                    form.type === "Stock In" ? "in" : "out"
                  }`}
                  disabled={products.length === 0}
                >
                  {form.type === "Stock In" ? "Confirm Stock In" : "Confirm Stock Out"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Stock;
