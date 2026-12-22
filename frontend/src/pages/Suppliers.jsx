
import { useMemo, useState } from "react";

import {
  FiPlus,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiTruck,
  FiMail,
  FiPhone,
  FiMapPin,
  FiUser,
  FiX,
  FiPackage
} from "react-icons/fi";

import { useInventory } from "../context/InventoryContext";
import { useAuth } from "../context/AuthContext";
import "../styles/suppliers.css";

const EMPTY_FORM = {
  name: "",
  contactPerson: "",
  email: "",
  phone: "",
  address: "",
  status: "Active"
};

function Suppliers() {
  const {
    suppliers,
    products,
    addSupplier,
    updateSupplier,
    deleteSupplier
  } = useInventory();

  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const activeCount = suppliers.filter(
    supplier => supplier.status === "Active"
  ).length;

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(supplier => {
      const searchText = search.toLowerCase();

      const matchesSearch =
        supplier.name?.toLowerCase().includes(searchText) ||
        supplier.contactPerson?.toLowerCase().includes(searchText) ||
        supplier.email?.toLowerCase().includes(searchText) ||
        supplier.phone?.toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "All" ||
        supplier.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [suppliers, search, statusFilter]);

  const getProductCount = supplierName =>
    products.filter(product => product.supplier === supplierName).length;

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowModal(true);
  };

  const openEditModal = supplier => {
    setEditingId(supplier.id);
    setForm({
      name: supplier.name || "",
      contactPerson: supplier.contactPerson || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
      status: supplier.status || "Active"
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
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

    const name = form.name.trim();

    if (!name) {
      setError("Please enter the supplier company name.");
      return;
    }

    const duplicate = suppliers.some(
      supplier =>
        supplier.name.toLowerCase() === name.toLowerCase() &&
        supplier.id !== editingId
    );

    if (duplicate) {
      setError("A supplier with this company name already exists.");
      return;
    }

    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (editingId) {
      updateSupplier(editingId, {
        ...form,
        name
      });
    } else {
      addSupplier({
        ...form,
        name
      });
    }

    closeModal();
  };

  const handleDelete = supplier => {
    const linkedProducts = getProductCount(supplier.name);

    if (linkedProducts > 0) {
      alert(
        `This supplier is linked to ${linkedProducts} product(s). Update those products to another supplier before deleting this supplier.`
      );
      return;
    }

    if (
      window.confirm(
        `Are you sure you want to delete "${supplier.name}"?`
      )
    ) {
      deleteSupplier(supplier.id);
    }
  };

  return (
    <div className="suppliers-page">
      <div className="suppliers-header">
        <div>
          <h1>Suppliers Management</h1>
          <p>Manage supplier information and business contacts.</p>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="supplier-primary-btn"
            onClick={openAddModal}
          >
            <FiPlus />
            Add Supplier
          </button>
        )}
      </div>

      <div className="supplier-stats">
        <div className="supplier-stat-card">
          <div className="supplier-stat-icon">
            <FiTruck />
          </div>
          <div>
            <span>Total Suppliers</span>
            <h2>{suppliers.length}</h2>
          </div>
        </div>

        <div className="supplier-stat-card">
          <div className="supplier-stat-icon active">
            <FiUser />
          </div>
          <div>
            <span>Active Suppliers</span>
            <h2>{activeCount}</h2>
          </div>
        </div>

        <div className="supplier-stat-card">
          <div className="supplier-stat-icon products">
            <FiPackage />
          </div>
          <div>
            <span>Products Supplied</span>
            <h2>{products.length}</h2>
          </div>
        </div>
      </div>

      <section className="suppliers-content">
        <div className="suppliers-toolbar">
          <div className="supplier-search">
            <FiSearch />
            <input
              type="text"
              placeholder="Search suppliers..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={event => setStatusFilter(event.target.value)}
            aria-label="Filter supplier status"
          >
            <option value="All">All Suppliers</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        <div className="suppliers-table-wrapper">
          <table className="suppliers-table">
            <thead>
              <tr>
                <th>Supplier</th>
                <th>Contact Person</th>
                <th>Contact Details</th>
                <th>Products</th>
                <th>Status</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {filteredSuppliers.length > 0 ? (
                filteredSuppliers.map(supplier => (
                  <tr key={supplier.id}>
                    <td>
                      <div className="supplier-company">
                        <div className="supplier-company-icon">
                          <FiTruck />
                        </div>
                        <div>
                          <strong>{supplier.name}</strong>
                          <span>{supplier.address || "No address added"}</span>
                        </div>
                      </div>
                    </td>

                    <td>{supplier.contactPerson || "—"}</td>

                    <td>
                      <div className="supplier-contact">
                        {supplier.email && (
                          <span>
                            <FiMail /> {supplier.email}
                          </span>
                        )}
                        {supplier.phone && (
                          <span>
                            <FiPhone /> {supplier.phone}
                          </span>
                        )}
                        {!supplier.email && !supplier.phone && "—"}
                      </div>
                    </td>

                    <td>
                      <span className="supplier-product-count">
                        {getProductCount(supplier.name)}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`supplier-status ${
                          supplier.status === "Active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {supplier.status}
                      </span>
                    </td>

                    {isAdmin && (
                      <td>
                        <div className="supplier-actions">
                          <button
                            type="button"
                            title="Edit supplier"
                            onClick={() => openEditModal(supplier)}
                          >
                            <FiEdit2 />
                          </button>

                          <button
                            type="button"
                            className="delete"
                            title="Delete supplier"
                            onClick={() => handleDelete(supplier)}
                          >
                            <FiTrash2 />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={isAdmin ? 6 : 5}
                    className="supplier-empty"
                  >
                    <FiTruck />
                    <strong>No suppliers found</strong>
                    <span>
                      Try another search or add a new supplier.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="supplier-results">
          Showing {filteredSuppliers.length} of {suppliers.length} suppliers
        </div>
      </section>

      {showModal && (
        <div
          className="supplier-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="supplier-modal"
            onClick={event => event.stopPropagation()}
          >
            <div className="supplier-modal-header">
              <div>
                <h2>{editingId ? "Edit Supplier" : "Add New Supplier"}</h2>
                <p>
                  {editingId
                    ? "Update supplier company information."
                    : "Enter the supplier's company and contact details."}
                </p>
              </div>

              <button
                type="button"
                className="supplier-close-btn"
                onClick={closeModal}
                aria-label="Close"
              >
                <FiX />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="supplier-form-grid">
                <div className="supplier-form-group full">
                  <label htmlFor="supplier-name">Company Name *</label>
                  <input
                    id="supplier-name"
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Enter company name"
                    required
                  />
                </div>

                <div className="supplier-form-group">
                  <label htmlFor="supplier-contact">Contact Person</label>
                  <input
                    id="supplier-contact"
                    name="contactPerson"
                    value={form.contactPerson}
                    onChange={handleChange}
                    placeholder="Contact person name"
                  />
                </div>

                <div className="supplier-form-group">
                  <label htmlFor="supplier-phone">Phone Number</label>
                  <input
                    id="supplier-phone"
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Enter phone number"
                  />
                </div>

                <div className="supplier-form-group full">
                  <label htmlFor="supplier-email">Email Address</label>
                  <input
                    id="supplier-email"
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="company@example.com"
                  />
                </div>

                <div className="supplier-form-group full">
                  <label htmlFor="supplier-address">Company Address</label>
                  <textarea
                    id="supplier-address"
                    name="address"
                    rows="3"
                    value={form.address}
                    onChange={handleChange}
                    placeholder="Enter company address"
                  />
                </div>

                <div className="supplier-form-group full">
                  <label htmlFor="supplier-status">Supplier Status</label>
                  <select
                    id="supplier-status"
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="supplier-form-error">{error}</div>
              )}

              <div className="supplier-modal-actions">
                <button
                  type="button"
                  className="supplier-cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="supplier-save-btn"
                >
                  {editingId ? "Save Changes" : "Add Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Suppliers;
