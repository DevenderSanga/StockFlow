
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import API_BASE_URL from "../services/api";
import { useAuth } from "./AuthContext";

const InventoryContext = createContext(null);

const TOKEN_KEY = "stockflow_token";

// --------------------------------------------------
// API HELPER
// --------------------------------------------------

const apiRequest = async (path, options = {}) => {
  const token = localStorage.getItem(TOKEN_KEY);

  const headers = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let data = {};

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

// --------------------------------------------------
// NORMALIZE BACKEND DATA
// MongoDB uses _id. Existing frontend pages use id.
// --------------------------------------------------

const getId = value => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value._id || value.id || "");
  }

  return String(value);
};

const normalizeProduct = product => ({
  ...product,
  id: getId(product._id || product.id),
  supplier:
    typeof product.supplier === "object"
      ? product.supplier?.name || ""
      : product.supplier || "",
  quantity: Number(product.quantity || 0),
  minStock: Number(product.minStock || 0),
  price: Number(product.price || 0),
});

const normalizeSupplier = supplier => ({
  ...supplier,
  id: getId(supplier._id || supplier.id),
  name: supplier.name || supplier.companyName || "",
  contactPerson: supplier.contactPerson || "",
  email: supplier.email || "",
  phone: supplier.phone || "",
  address: supplier.address || "",
  status: supplier.status || "Active",
});

const normalizeMovement = (movement, productList = []) => {
  const product = movement.product;
  const productId = getId(
    product?._id || product || movement.productId
  );

  const matchingProduct = productList.find(
    item => item.id === productId
  );

  const productName =
    product?.name ||
    matchingProduct?.name ||
    movement.productName ||
    "Unknown Product";

  return {
    ...movement,
    id: getId(movement._id || movement.id),
    productId,
    productName,
    product: productName,
    sku: product?.sku || matchingProduct?.sku || movement.sku || "",
    type: movement.type || "",
    quantity: Number(movement.quantity || 0),
    previousQuantity: Number(movement.previousQuantity || 0),
    newQuantity: Number(movement.newQuantity || 0),
    reference: movement.reference || movement.reason || "",
    note: movement.reason || movement.note || "",
    performedBy:
      movement.createdBy?.name ||
      movement.performedBy ||
      "User",
    date: movement.createdAt || movement.date || "",
    createdAt: movement.createdAt || "",
  };
};

const normalizePurchase = purchase => {
  const supplier =
    purchase.supplier && typeof purchase.supplier === "object"
      ? purchase.supplier
      : null;

  return {
    ...purchase,
    id: getId(purchase._id || purchase.id),
    supplierId: getId(supplier?._id || purchase.supplier),
    supplierName:
      supplier?.name ||
      purchase.supplierName ||
      "",
    items: (purchase.items || []).map(item => {
      const product =
        item.product && typeof item.product === "object"
          ? item.product
          : null;

      const quantity = Number(item.quantity || 0);
      const unitPrice = Number(item.unitPrice || 0);

      return {
        ...item,
        productId: getId(product?._id || item.product),
        productName:
          product?.name ||
          item.productName ||
          "Unknown Product",
        sku: product?.sku || item.sku || "",
        quantity,
        unitPrice,
        total: Number(item.total ?? quantity * unitPrice),
      };
    }),
    totalAmount: Number(purchase.totalAmount || 0),
    createdBy:
      purchase.createdBy?.name ||
      purchase.createdBy ||
      "User",
    receivedBy:
      purchase.receivedBy?.name ||
      purchase.receivedBy ||
      "",
    createdAt: purchase.createdAt || "",
    receivedAt: purchase.receivedAt || null,
  };
};

const normalizeSale = sale => ({
  ...sale,
  id: getId(sale._id || sale.id),
  items: (sale.items || []).map(item => {
    const product =
      item.product && typeof item.product === "object"
        ? item.product
        : null;

    const quantity = Number(item.quantity || 0);
    const unitPrice = Number(item.unitPrice || 0);

    return {
      ...item,
      productId: getId(product?._id || item.product || item.productId),
      productName:
        product?.name ||
        item.productName ||
        "Unknown Product",
      sku: product?.sku || item.sku || "",
      quantity,
      unitPrice,
      total: Number(item.total ?? quantity * unitPrice),
    };
  }),
  totalAmount: Number(sale.totalAmount || 0),
  createdBy:
    sale.createdBy?.name ||
    sale.createdBy ||
    "User",
  completedBy:
    sale.completedBy?.name ||
    sale.completedBy ||
    "",
  createdAt: sale.createdAt || "",
  completedAt: sale.completedAt || null,
});

const normalizeAlert = alert => {
  const product =
    alert.product && typeof alert.product === "object"
      ? alert.product
      : null;

  return {
    ...alert,
    id: getId(alert._id || alert.id),
    productId: getId(product?._id || alert.product),
    productName:
      product?.name ||
      alert.productName ||
      "Unknown Product",
    sku: product?.sku || alert.sku || "",
    quantity: Number(product?.quantity ?? alert.quantity ?? 0),
    minStock: Number(product?.minStock ?? alert.minStock ?? 0),
    priority: alert.severity || alert.priority || "Warning",
    status: alert.status || "Active",
    createdAt: alert.createdAt || "",
    resolvedAt: alert.resolvedAt || null,
  };
};

const normalizeBusinessTransaction = transaction => ({
  ...transaction,
  id: getId(transaction._id || transaction.id),
  createdBy:
    transaction.createdBy?.name ||
    transaction.createdBy ||
    "User",
  createdAt: transaction.createdAt || "",
});

// --------------------------------------------------
// PROVIDER
// --------------------------------------------------

export function InventoryProvider({ children }) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [businessTransactions, setBusinessTransactions] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [alerts, setAlerts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // --------------------------------------------------
  // LOAD ALL COMPANY DATA
  // --------------------------------------------------

  const refreshInventory = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setProducts([]);
      setSuppliers([]);
      setTransactions([]);
      setBusinessTransactions([]);
      setPurchases([]);
      setSales([]);
      setAlerts([]);

      return {
        success: false,
        message: "You are not authenticated.",
      };
    }

    try {
      const [
        productData,
        supplierData,
        stockData,
        purchaseData,
        salesData,
        transactionData,
        alertData,
      ] = await Promise.all([
        apiRequest("/products"),
        apiRequest("/suppliers"),
        apiRequest("/stock"),
        apiRequest("/purchases"),
        apiRequest("/sales"),
        apiRequest("/transactions"),
        apiRequest("/alerts"),
      ]);

      const normalizedProducts = (
        productData.products || []
      ).map(normalizeProduct);

      const normalizedSuppliers = (
        supplierData.suppliers || []
      ).map(normalizeSupplier);

      const normalizedMovements = (
        stockData.movements || []
      ).map(movement =>
        normalizeMovement(movement, normalizedProducts)
      );

      const normalizedPurchases = (
        purchaseData.purchases || []
      ).map(normalizePurchase);

      const normalizedSales = (
        salesData.sales || []
      ).map(normalizeSale);

      const normalizedBusinessTransactions = (
        transactionData.transactions || []
      ).map(normalizeBusinessTransaction);

      const normalizedAlerts = (
        alertData.alerts || []
      ).map(normalizeAlert);

      setProducts(normalizedProducts);
      setSuppliers(normalizedSuppliers);
      setTransactions(normalizedMovements);
      setBusinessTransactions(normalizedBusinessTransactions);
      setPurchases(normalizedPurchases);
      setSales(normalizedSales);
      setAlerts(normalizedAlerts);

      setError("");

      return { success: true };
    } catch (err) {
      console.error("Inventory loading failed:", err);

      setError(err.message || "Unable to load inventory data.");

      return {
        success: false,
        message: err.message || "Unable to load inventory data.",
      };
    }
  }, []);

  // --------------------------------------------------
  // LOAD DATA WHEN USER LOGS IN
  // CLEAR DATA WHEN USER LOGS OUT
  // --------------------------------------------------

  useEffect(() => {
    let active = true;

    const loadData = async () => {
      if (authLoading) return;

      if (!isAuthenticated || !user?.id) {
        setProducts([]);
        setSuppliers([]);
        setTransactions([]);
        setBusinessTransactions([]);
        setPurchases([]);
        setSales([]);
        setAlerts([]);
        setError("");
        setLoading(false);
        return;
      }

      setLoading(true);

      // Prevent showing previously loaded company data.
      setProducts([]);
      setSuppliers([]);
      setTransactions([]);
      setBusinessTransactions([]);
      setPurchases([]);
      setSales([]);
      setAlerts([]);

      const result = await refreshInventory();

      if (active) {
        if (!result.success) {
          setError(result.message);
        }

        setLoading(false);
      }
    };

    loadData();

    return () => {
      active = false;
    };
  }, [
    authLoading,
    isAuthenticated,
    user?.id,
    refreshInventory,
  ]);

  // --------------------------------------------------
  // PRODUCT AND STOCK CALCULATIONS
  // --------------------------------------------------

  const lowStockProducts = useMemo(
    () =>
      products.filter(
        product =>
          Number(product.quantity) <= Number(product.minStock)
      ),
    [products]
  );

  const totalProducts = products.length;

  const totalStock = useMemo(
    () =>
      products.reduce(
        (total, product) =>
          total + Number(product.quantity || 0),
        0
      ),
    [products]
  );

  const stockValue = useMemo(
    () =>
      products.reduce(
        (total, product) =>
          total +
          Number(product.quantity || 0) *
            Number(product.price || 0),
        0
      ),
    [products]
  );

  // --------------------------------------------------
  // PRODUCT MANAGEMENT
  // --------------------------------------------------

  const addProduct = async product => {
    try {
      const data = await apiRequest("/products", {
        method: "POST",
        body: JSON.stringify(product),
      });

      await refreshInventory();

      return {
        success: true,
        product: data.product
          ? normalizeProduct(data.product)
          : null,
        message: data.message || "Product added successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  const updateProduct = async (id, updatedData) => {
    try {
      const data = await apiRequest(`/products/${id}`, {
        method: "PUT",
        body: JSON.stringify(updatedData),
      });

      await refreshInventory();

      return {
        success: true,
        product: data.product
          ? normalizeProduct(data.product)
          : null,
        message: data.message || "Product updated successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  const deleteProduct = async id => {
    try {
      const data = await apiRequest(`/products/${id}`, {
        method: "DELETE",
      });

      await refreshInventory();

      return {
        success: true,
        message: data.message || "Product deleted successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  // --------------------------------------------------
  // SUPPLIER MANAGEMENT
  // --------------------------------------------------

  const addSupplier = async supplier => {
    try {
      const data = await apiRequest("/suppliers", {
        method: "POST",
        body: JSON.stringify(supplier),
      });

      await refreshInventory();

      return {
        success: true,
        supplier: data.supplier
          ? normalizeSupplier(data.supplier)
          : null,
        message: data.message || "Supplier added successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  const updateSupplier = async (id, updatedData) => {
    try {
      const data = await apiRequest(`/suppliers/${id}`, {
        method: "PUT",
        body: JSON.stringify(updatedData),
      });

      await refreshInventory();

      return {
        success: true,
        supplier: data.supplier
          ? normalizeSupplier(data.supplier)
          : null,
        message: data.message || "Supplier updated successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  const deleteSupplier = async id => {
    try {
      const data = await apiRequest(`/suppliers/${id}`, {
        method: "DELETE",
      });

      await refreshInventory();

      return {
        success: true,
        message: data.message || "Supplier deleted successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  // --------------------------------------------------
  // MANUAL STOCK IN / STOCK OUT
  // --------------------------------------------------

  const adjustStock = async ({
    productId,
    type,
    quantity,
    reference = "",
    note = "",
  }) => {
    const amount = Number(quantity);

    if (!productId) {
      return {
        success: false,
        message: "Please select a product.",
      };
    }

    if (!["Stock In", "Stock Out"].includes(type)) {
      return {
        success: false,
        message: "Invalid stock movement type.",
      };
    }

    if (!Number.isInteger(amount) || amount <= 0) {
      return {
        success: false,
        message: "Enter a valid whole-number quantity.",
      };
    }

    const reason = [note, reference]
      .filter(Boolean)
      .join(" | ") || "Manual stock adjustment";

    try {
      const data = await apiRequest("/stock/adjust", {
        method: "POST",
        body: JSON.stringify({
          productId,
          type,
          quantity: amount,
          reason,
        }),
      });

      await refreshInventory();

      return {
        success: true,
        movement: data.movement
          ? normalizeMovement(data.movement, products)
          : null,
        message: data.message || "Stock updated successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  // --------------------------------------------------
  // PURCHASE MANAGEMENT
  // --------------------------------------------------

  const addPurchase = async ({
    supplierId,
    items,
    notes = "",
  }) => {
    if (!supplierId) {
      return {
        success: false,
        message: "Please select a supplier.",
      };
    }

    const supplier = suppliers.find(
      item => item.id === supplierId
    );

    if (!supplier) {
      return {
        success: false,
        message: "Selected supplier was not found.",
      };
    }

    if (supplier.status !== "Active") {
      return {
        success: false,
        message: "This supplier is not active.",
      };
    }

    if (!Array.isArray(items) || items.length === 0) {
      return {
        success: false,
        message: "Please add at least one product.",
      };
    }

    const validatedItems = [];

    for (const item of items) {
      const product = products.find(
        product => product.id === item.productId
      );

      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (!product) {
        return {
          success: false,
          message: "One of the selected products was not found.",
        };
      }

      if (!Number.isInteger(quantity) || quantity <= 0) {
        return {
          success: false,
          message: `Enter a valid quantity for ${product.name}.`,
        };
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return {
          success: false,
          message: `Enter a valid unit price for ${product.name}.`,
        };
      }

      validatedItems.push({
        product: product.id,
        quantity,
        unitPrice,
      });
    }

    try {
      const data = await apiRequest("/purchases", {
        method: "POST",
        body: JSON.stringify({
          purchaseNumber: `PO-${Date.now()}`,
          supplier: supplierId,
          items: validatedItems,
          notes,
        }),
      });

      await refreshInventory();

      return {
        success: true,
        purchase: data.purchase
          ? normalizePurchase(data.purchase)
          : null,
        message: data.message || "Purchase order created successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  const receivePurchase = async purchaseId => {
    try {
      const data = await apiRequest(
        `/purchases/${purchaseId}/receive`,
        { method: "POST" }
      );

      await refreshInventory();

      return {
        success: true,
        purchase: data.purchase
          ? normalizePurchase(data.purchase)
          : null,
        message: data.message || "Purchase received successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  const cancelPurchase = async purchaseId => {
    try {
      const data = await apiRequest(
        `/purchases/${purchaseId}/cancel`,
        { method: "POST" }
      );

      await refreshInventory();

      return {
        success: true,
        message: data.message || "Purchase cancelled successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  // --------------------------------------------------
  // SALES MANAGEMENT
  // --------------------------------------------------

  const addSale = async ({
    customerName,
    customerEmail = "",
    customerPhone = "",
    items,
    notes = "",
  }) => {
    if (!customerName?.trim()) {
      return {
        success: false,
        message: "Please enter the customer name.",
      };
    }

    if (!Array.isArray(items) || items.length === 0) {
      return {
        success: false,
        message: "Please add at least one product.",
      };
    }

    const productIds = items.map(item => item.productId);

    if (productIds.some(id => !id)) {
      return {
        success: false,
        message: "Please select a product for every item.",
      };
    }

    if (new Set(productIds).size !== productIds.length) {
      return {
        success: false,
        message: "The same product cannot be added more than once.",
      };
    }

    const validatedItems = [];

    for (const item of items) {
      const product = products.find(
        product => product.id === item.productId
      );

      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);

      if (!product) {
        return {
          success: false,
          message: "One of the selected products was not found.",
        };
      }

      if (!Number.isInteger(quantity) || quantity <= 0) {
        return {
          success: false,
          message: `Enter a valid quantity for ${product.name}.`,
        };
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return {
          success: false,
          message: `Enter a valid selling price for ${product.name}.`,
        };
      }

      validatedItems.push({
        productId: product.id,
        quantity,
        unitPrice,
      });
    }

    try {
      const data = await apiRequest("/sales", {
        method: "POST",
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail,
          customerPhone,
          items: validatedItems,
          notes,
        }),
      });

      await refreshInventory();

      return {
        success: true,
        sale: data.sale
          ? normalizeSale(data.sale)
          : null,
        message: data.message || "Sales order created successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  const completeSale = async saleId => {
    try {
      const data = await apiRequest(
        `/sales/${saleId}/complete`,
        { method: "POST" }
      );

      await refreshInventory();

      return {
        success: true,
        sale: data.sale
          ? normalizeSale(data.sale)
          : null,
        message: data.message || "Sale completed successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  const cancelSale = async saleId => {
    try {
      const data = await apiRequest(
        `/sales/${saleId}/cancel`,
        { method: "POST" }
      );

      await refreshInventory();

      return {
        success: true,
        message: data.message || "Sale cancelled successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  // --------------------------------------------------
  // ALERT MANAGEMENT
  // Backend automatically creates and resolves alerts.
  // --------------------------------------------------

  const resolveAlert = async alertId => {
    try {
      const data = await apiRequest(
        `/alerts/${alertId}/resolve`,
        { method: "PUT" }
      );

      await refreshInventory();

      return {
        success: true,
        message: data.message || "Alert resolved successfully.",
      };
    } catch (err) {
      return {
        success: false,
        message: err.message,
      };
    }
  };

  // --------------------------------------------------
  // CONTEXT VALUES
  // --------------------------------------------------

  return (
    <InventoryContext.Provider
      value={{
        products,
        setProducts,

        suppliers,
        setSuppliers,

        transactions,
        setTransactions,

        businessTransactions,

        purchases,
        setPurchases,

        sales,
        setSales,

        alerts,
        setAlerts,

        lowStockProducts,
        totalProducts,
        totalStock,
        stockValue,

        loading,
        error,
        refreshInventory,

        addProduct,
        updateProduct,
        deleteProduct,

        adjustStock,

        addSupplier,
        updateSupplier,
        deleteSupplier,

        addPurchase,
        receivePurchase,
        cancelPurchase,

        addSale,
        completeSale,
        cancelSale,

        resolveAlert,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}

// --------------------------------------------------
// CUSTOM HOOK
// --------------------------------------------------

export function useInventory() {
  const context = useContext(InventoryContext);

  if (!context) {
    throw new Error(
      "useInventory must be used inside InventoryProvider"
    );
  }

  return context;
}
