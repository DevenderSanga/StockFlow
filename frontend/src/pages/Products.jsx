
import { useMemo, useState } from "react";

import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiPackage,
  FiX,
  FiAlertTriangle,
  FiFilter,
} from "react-icons/fi";

import { useInventory } from "../context/InventoryContext";
import { useAuth } from "../context/AuthContext";

import "../styles/products.css";

const EMPTY_FORM = {
  name: "",
  sku: "",
  category: "Electronics",
  supplier: "",
  quantity: "",
  minStock: "",
  price: "",
  status: "Active",
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));

const getStockStatus = (product) => {
  const quantity = Number(product.quantity || 0);
  const minStock = Number(product.minStock || 0);

  if (quantity === 0) return "Out of Stock";
  if (quantity <= minStock) return "Low Stock";

  return "In Stock";
};

function Products() {
  const {
    products,
    suppliers,
    addProduct,
    updateProduct,
    deleteProduct,
    loading,
  } = useInventory();

  const { user } = useAuth();

  const isAdmin = user?.role === "admin";

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stockFilter, setStockFilter] = useState("All");

  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [pageError, setPageError] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const categories = useMemo(
    () => [...new Set(products.map((item) => item.category).filter(Boolean))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchValue = search.toLowerCase().trim();

      const matchesSearch =
        (product.name || "").toLowerCase().includes(searchValue) ||
        (product.sku || "").toLowerCase().includes(searchValue);

      const matchesCategory =
        categoryFilter === "All" ||
        product.category === categoryFilter;

      const stockStatus = getStockStatus(product);

      const matchesStock =
        stockFilter === "All" ||
        stockStatus === stockFilter;

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, search, categoryFilter, stockFilter]);

  const totalProducts = products.length;

  const lowStockCount = products.filter(
    (item) => getStockStatus(item) === "Low Stock"
  ).length;

  const outOfStockCount = products.filter(
    (item) => getStockStatus(item) === "Out of Stock"
  ).length;

  const totalStockValue = products.reduce(
    (total, item) =>
      total +
      Number(item.quantity || 0) * Number(item.price || 0),
    0
  );

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData(EMPTY_FORM);
    setFormError("");
    setPageError("");
    setShowModal(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);

    setFormData({
      name: product.name || "",
      sku: product.sku || "",
      category: product.category || "Electronics",
      supplier: product.supplier || "",
      quantity: product.quantity ?? "",
      minStock: product.minStock ?? "",
      price: product.price ?? "",
      status: product.status || "Active",
    });

    setFormError("");
    setPageError("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (isSaving) return;

    setShowModal(false);
    setEditingProduct(null);
    setFormData(EMPTY_FORM);
    setFormError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setPageError("");

    const name = formData.name.trim();
    const sku = formData.sku.trim().toUpperCase();

    if (
      !name ||
      !sku ||
      formData.quantity === "" ||
      formData.minStock === "" ||
      formData.price === ""
    ) {
      setFormError("Please fill in all required fields.");
      return;
    }

    const duplicateSKU = products.some(
      (item) =>
        item.sku.toLowerCase() === sku.toLowerCase() &&
        item.id !== editingProduct?.id
    );

    if (duplicateSKU) {
      setFormError("This SKU already exists. Please use a different SKU.");
      return;
    }

    const quantity = Number(formData.quantity);
    const minStock = Number(formData.minStock);
    const price = Number(formData.price);

    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(minStock) ||
      !Number.isFinite(price) ||
      quantity < 0 ||
      minStock < 0 ||
      price < 0 ||
      !Number.isInteger(quantity) ||
      !Number.isInteger(minStock)
    ) {
      setFormError(
        "Quantity and minimum stock must be whole numbers. Values cannot be negative."
      );
      return;
    }

    const productData = {
      name,
      sku,
      category: formData.category,
      supplier: formData.supplier,
      quantity,
      minStock,
      price,
      status: formData.status,
    };

    try {
      setIsSaving(true);

      if (editingProduct) {
        await updateProduct(editingProduct.id, productData);
      } else {
        await addProduct(productData);
      }

      setShowModal(false);
      setEditingProduct(null);
      setFormData(EMPTY_FORM);
      setFormError("");
    } catch (error) {
      setFormError(
        error.message || "Unable to save the product. Please try again."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    setPageError("");

    try {
      setDeletingId(product.id);
      await deleteProduct(product.id);
    } catch (error) {
      setPageError(
        error.message || "Unable to delete the product. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="products-page">
      <div className="products-header">
        <div>
          <h1>Products Management</h1>
          <p>Manage your products, stock levels and product details.</p>
        </div>

        {isAdmin && (
          <button
            className="product-primary-btn"
            onClick={openAddModal}
          >
            <FiPlus />
            Add Product
          </button>
        )}
      </div>

      {pageError && (
        <div className="product-form-error">
          {pageError}
        </div>
      )}

      {/* Summary cards */}
      <div className="product-stats">
        <div className="product-stat-card">
          <div className="product-stat-icon">
            <FiPackage />
          </div>
          <div>
            <span>Total Products</span>
            <h2>{totalProducts}</h2>
          </div>
        </div>

        <div className="product-stat-card">
          <div className="product-stat-icon warning">
            <FiAlertTriangle />
          </div>
          <div>
            <span>Low Stock</span>
            <h2>{lowStockCount}</h2>
          </div>
        </div>

        <div className="product-stat-card">
          <div className="product-stat-icon danger">
            <FiAlertTriangle />
          </div>
          <div>
            <span>Out of Stock</span>
            <h2>{outOfStockCount}</h2>
          </div>
        </div>

        <div className="product-stat-card">
          <div className="product-stat-icon success">
            <FiPackage />
          </div>
          <div>
            <span>Total Stock Value</span>
            <h2>{formatCurrency(totalStockValue)}</h2>
          </div>
        </div>
      </div>

      {/* Search and filters */}
      <div className="products-toolbar">
        <div className="product-search">
          <FiSearch />
          <input
            type="text"
            placeholder="Search product name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="product-filter">
          <FiFilter />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>

            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div className="product-filter">
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value)}
          >
            <option value="All">All Stock Status</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Products table */}
      <div className="products-table-card">
        <div className="products-table-heading">
          <div>
            <h3>All Products</h3>
            <p>{filteredProducts.length} products found</p>
          </div>
        </div>

        <div className="products-table-wrapper">
          <table className="products-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Supplier</th>
                <th>Quantity</th>
                <th>Min. Stock</th>
                <th>Price</th>
                <th>Stock Status</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {filteredProducts.map((product) => {
                const stockStatus = getStockStatus(product);

                return (
                  <tr key={product.id}>
                    <td>
                      <div className="product-name-cell">
                        <div className="product-avatar">
                          {product.name.charAt(0).toUpperCase()}
                        </div>

                        <strong>{product.name}</strong>
                      </div>
                    </td>

                    <td>{product.sku}</td>
                    <td>{product.category}</td>
                    <td>{product.supplier || "—"}</td>

                    <td>
                      <strong>{product.quantity}</strong>
                    </td>

                    <td>{product.minStock}</td>
                    <td>{formatCurrency(product.price)}</td>

                    <td>
                      <span
                        className={`stock-badge ${stockStatus
                          .toLowerCase()
                          .replaceAll(" ", "-")}`}
                      >
                        {stockStatus}
                      </span>
                    </td>

                    {isAdmin && (
                      <td>
                        <div className="product-actions">
                          <button
                            className="product-action-btn edit"
                            onClick={() => openEditModal(product)}
                            title="Edit product"
                            disabled={deletingId === product.id}
                          >
                            <FiEdit2 />
                          </button>

                          <button
                            className="product-action-btn delete"
                            onClick={() => handleDelete(product)}
                            title="Delete product"
                            disabled={deletingId === product.id}
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}

              {filteredProducts.length === 0 && (
                <tr>
                  <td
                    colSpan={isAdmin ? 9 : 8}
                    className="products-empty"
                  >
                    <FiPackage />
                    <strong>
                      {loading ? "Loading products..." : "No products found"}
                    </strong>
                    {!loading && (
                      <span>Try changing your search or filters.</span>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {showModal && (
        <div
          className="product-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="product-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="product-modal-header">
              <div>
                <h2>
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <p>
                  {editingProduct
                    ? "Update the product information."
                    : "Enter the details to add a new product."}
                </p>
              </div>

              <button
                type="button"
                className="product-modal-close"
                onClick={closeModal}
                disabled={isSaving}
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {formError && (
                <div className="product-form-error">
                  {formError}
                </div>
              )}

              <div className="product-form-grid">
                <div className="product-form-group">
                  <label>Product Name *</label>
                  <input
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter product name"
                    required
                  />
                </div>

                <div className="product-form-group">
                  <label>SKU *</label>
                  <input
                    name="sku"
                    value={formData.sku}
                    onChange={handleChange}
                    placeholder="e.g. ELEC-004"
                    required
                  />
                </div>

                <div className="product-form-group">
                  <label>Category *</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                  >
                    <option>Electronics</option>
                    <option>Furniture</option>
                    <option>Stationery</option>
                    <option>Accessories</option>
                    <option>Other</option>
                  </select>
                </div>

                <div className="product-form-group">
                  <label>Supplier</label>
                  <select
                    name="supplier"
                    value={formData.supplier}
                    onChange={handleChange}
                  >
                    <option value="">Select Supplier</option>

                    {suppliers
                      .filter((supplier) => supplier.status === "Active")
                      .map((supplier) => (
                        <option key={supplier.id} value={supplier.name}>
                          {supplier.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="product-form-group">
                  <label>Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleChange}
                    placeholder="Enter quantity"
                    required
                  />
                </div>

                <div className="product-form-group">
                  <label>Minimum Stock *</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    name="minStock"
                    value={formData.minStock}
                    onChange={handleChange}
                    placeholder="Enter minimum stock"
                    required
                  />
                </div>

                <div className="product-form-group">
                  <label>Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="price"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="Enter product price"
                    required
                  />
                </div>

                <div className="product-form-group">
                  <label>Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="product-modal-footer">
                <button
                  type="button"
                  className="product-cancel-btn"
                  onClick={closeModal}
                  disabled={isSaving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="product-primary-btn"
                  disabled={isSaving}
                >
                  <FiPlus />
                  {isSaving
                    ? "Saving..."
                    : editingProduct
                    ? "Save Changes"
                    : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Products;
