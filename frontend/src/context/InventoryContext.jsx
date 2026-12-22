
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import { storage } from "../utils/storage";

import {
  initialProducts,
  initialSuppliers,
  initialTransactions
} from "../data/initialData";

const InventoryContext = createContext(null);

export function InventoryProvider({ children }) {
  const [products, setProducts] = useState(
    () => storage.get("ims_products", initialProducts)
  );

  const [suppliers, setSuppliers] = useState(() => {
    const saved = storage.get("ims_suppliers", initialSuppliers);

    return (Array.isArray(saved) ? saved : []).map((supplier, index) => {
      if (typeof supplier === "string") {
        return {
          id: `SUP${index + 1}`,
          name: supplier,
          contactPerson: "",
          email: "",
          phone: "",
          address: "",
          status: "Active"
        };
      }

      return {
        id: supplier.id || `SUP${index + 1}`,
        name: supplier.name || supplier.companyName || "",
        contactPerson: supplier.contactPerson || "",
        email: supplier.email || "",
        phone: supplier.phone || "",
        address: supplier.address || "",
        status: supplier.status || "Active"
      };
    });
  });

  const [transactions, setTransactions] = useState(
    () => storage.get("ims_transactions", initialTransactions)
  );

  // Purchase orders
  const [purchases, setPurchases] = useState(
    () => storage.get("ims_purchases", [])
  );

  // Persist data
  useEffect(() => {
    storage.set("ims_products", products);
  }, [products]);

  useEffect(() => {
    storage.set("ims_suppliers", suppliers);
  }, [suppliers]);

  useEffect(() => {
    storage.set("ims_transactions", transactions);
  }, [transactions]);

  useEffect(() => {
    storage.set("ims_purchases", purchases);
  }, [purchases]);

  // Supplier management
  const addSupplier = supplier => {
    const newSupplier = {
      ...supplier,
      id: `SUP${Date.now()}`
    };

    setSuppliers(prev => [...prev, newSupplier]);

    return { success: true, supplier: newSupplier };
  };

  const updateSupplier = (id, updatedData) => {
    setSuppliers(prev =>
      prev.map(supplier =>
        supplier.id === id
          ? { ...supplier, ...updatedData }
          : supplier
      )
    );
  };

  const deleteSupplier = id => {
    setSuppliers(prev =>
      prev.filter(supplier => supplier.id !== id)
    );
  };

  // Product and stock calculations
  const lowStockProducts = products.filter(
    product => Number(product.quantity) <= Number(product.minStock)
  );

  const totalProducts = products.length;

  const totalStock = products.reduce(
    (total, product) =>
      total + Number(product.quantity || 0),
    0
  );

  const stockValue = products.reduce(
    (total, product) =>
      total +
      Number(product.quantity || 0) *
      Number(product.price || 0),
    0
  );

  // Product management
  const addProduct = product => {
    const newProduct = {
      ...product,
      id: `PRD${Date.now()}`
    };

    setProducts(prev => [...prev, newProduct]);

    return { success: true, product: newProduct };
  };

  const updateProduct = (id, updatedData) => {
    setProducts(prev =>
      prev.map(product =>
        product.id === id
          ? { ...product, ...updatedData }
          : product
      )
    );
  };

  const deleteProduct = id => {
    setProducts(prev =>
      prev.filter(product => product.id !== id)
    );
  };

  // Stock In / Stock Out
  const adjustStock = ({
    productId,
    type,
    quantity,
    reference = "",
    note = "",
    performedBy = "User"
  }) => {
    const amount = Number(quantity);

    if (!productId) {
      return { success: false, message: "Please select a product." };
    }

    if (!["Stock In", "Stock Out"].includes(type)) {
      return { success: false, message: "Invalid stock movement type." };
    }

    if (!Number.isInteger(amount) || amount <= 0) {
      return {
        success: false,
        message: "Enter a valid whole-number quantity."
      };
    }

    const product = products.find(item => item.id === productId);

    if (!product) {
      return { success: false, message: "Product not found." };
    }

    const currentQuantity = Number(product.quantity || 0);

    if (type === "Stock Out" && amount > currentQuantity) {
      return {
        success: false,
        message: `Only ${currentQuantity} units are currently available.`
      };
    }

    const newQuantity =
      type === "Stock In"
        ? currentQuantity + amount
        : currentQuantity - amount;

    setProducts(prev =>
      prev.map(item =>
        item.id === productId
          ? { ...item, quantity: newQuantity }
          : item
      )
    );

    const movement = {
      id: `TRN${Date.now()}`,
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      type,
      quantity: amount,
      previousQuantity: currentQuantity,
      newQuantity,
      reference,
      note,
      performedBy,
      date: new Date().toISOString()
    };

    setTransactions(prev => [movement, ...prev]);

    return { success: true, movement };
  };

  // PURCHASE MANAGEMENT

  // Create a purchase order
  const addPurchase = ({
    supplierId,
    items,
    notes = "",
    createdBy = "User"
  }) => {
    if (!supplierId) {
      return {
        success: false,
        message: "Please select a supplier."
      };
    }

    const supplier = suppliers.find(
      item => item.id === supplierId
    );

    if (!supplier) {
      return {
        success: false,
        message: "Selected supplier was not found."
      };
    }

    if (supplier.status !== "Active") {
      return {
        success: false,
        message: "This supplier is not active."
      };
    }

    if (!Array.isArray(items) || items.length === 0) {
      return {
        success: false,
        message: "Please add at least one product."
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
          message: "One of the selected products was not found."
        };
      }

      if (!Number.isInteger(quantity) || quantity <= 0) {
        return {
          success: false,
          message: `Enter a valid quantity for ${product.name}.`
        };
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return {
          success: false,
          message: `Enter a valid unit price for ${product.name}.`
        };
      }

      validatedItems.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        quantity,
        unitPrice,
        total: quantity * unitPrice
      });
    }

    const totalAmount = validatedItems.reduce(
      (total, item) => total + item.total,
      0
    );

    const purchase = {
      id: `PUR${Date.now()}`,
      purchaseNumber: `PO-${Date.now()}`,
      supplierId: supplier.id,
      supplierName: supplier.name,
      items: validatedItems,
      totalAmount,
      notes,
      status: "Pending",
      createdBy,
      createdAt: new Date().toISOString(),
      receivedAt: null
    };

    setPurchases(prev => [purchase, ...prev]);

    return {
      success: true,
      purchase
    };
  };

  // Receive a purchase order and update stock
  const receivePurchase = (purchaseId, receivedBy = "User") => {
    const purchase = purchases.find(
      item => item.id === purchaseId
    );

    if (!purchase) {
      return {
        success: false,
        message: "Purchase order not found."
      };
    }

    if (purchase.status !== "Pending") {
      return {
        success: false,
        message: "Only pending purchases can be received."
      };
    }

    // Validate all products before updating anything
    for (const item of purchase.items) {
      const productExists = products.some(
        product => product.id === item.productId
      );

      if (!productExists) {
        return {
          success: false,
          message: `${item.productName} no longer exists.`
        };
      }
    }

    const movements = purchase.items.map(item => {
      const product = products.find(
        product => product.id === item.productId
      );

      const previousQuantity = Number(product.quantity || 0);
      const newQuantity = previousQuantity + Number(item.quantity);

      return {
        id: `TRN${Date.now()}-${item.productId}`,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        type: "Stock In",
        quantity: Number(item.quantity),
        previousQuantity,
        newQuantity,
        reference: purchase.purchaseNumber,
        note: `Purchase received from ${purchase.supplierName}`,
        performedBy: receivedBy,
        date: new Date().toISOString()
      };
    });

    // Update product quantities
    setProducts(prev =>
      prev.map(product => {
        const movement = movements.find(
          item => item.productId === product.id
        );

        return movement
          ? { ...product, quantity: movement.newQuantity }
          : product;
      })
    );

    // Add stock transactions
    setTransactions(prev => [...movements, ...prev]);

    // Update purchase status
    setPurchases(prev =>
      prev.map(item =>
        item.id === purchaseId
          ? {
            ...item,
            status: "Received",
            receivedBy,
            receivedAt: new Date().toISOString()
          }
          : item
      )
    );

    return {
      success: true,
      movements
    };
  };

  // Cancel a pending purchase
  const cancelPurchase = purchaseId => {
    const purchase = purchases.find(
      item => item.id === purchaseId
    );

    if (!purchase) {
      return {
        success: false,
        message: "Purchase order not found."
      };
    }

    if (purchase.status !== "Pending") {
      return {
        success: false,
        message: "Only pending purchases can be cancelled."
      };
    }

    setPurchases(prev =>
      prev.map(item =>
        item.id === purchaseId
          ? {
            ...item,
            status: "Cancelled",
            cancelledAt: new Date().toISOString()
          }
          : item
      )
    );

    return { success: true };
  };
  const [sales, setSales] = useState(
    () => storage.get("ims_sales", [])
  );

  // Alert management
  const [alerts, setAlerts] = useState(
    () => storage.get("ims_alerts", [])
  );
  useEffect(() => {
    storage.set("ims_sales", sales);
  }, [sales]);

  useEffect(() => {
    storage.set("ims_alerts", alerts);
  }, [alerts]);

  // Automatically create, update, and resolve stock alerts
  useEffect(() => {
    const stockConditions = products.map(product => {
      const quantity = Number(product.quantity || 0);
      const minStock = Number(product.minStock ?? 0);

      let type = null;
      let priority = null;
      let message = "";

      if (quantity <= 0) {
        type = "Out of Stock";
        priority = "Critical";
        message = `${product.name} is out of stock.`;
      } else if (quantity <= minStock) {
        type = "Low Stock";
        priority = "Warning";
        message = `${product.name} has reached its minimum stock level.`;
      }

      return { product, quantity, minStock, type, priority, message };
    });

    setAlerts(previousAlerts => {
      let updatedAlerts = previousAlerts.map(alert => {
        if (alert.status === "Resolved") return alert;

        const condition = stockConditions.find(
          item => item.product.id === alert.productId
        );

        // Resolve the old alert when stock recovers or its alert type changes.
        if (!condition || condition.type !== alert.type) {
          return {
            ...alert,
            status: "Resolved",
            resolvedAt: new Date().toISOString()
          };
        }

        // Keep the alert's stock information current.
        return {
          ...alert,
          productName: condition.product.name,
          sku: condition.product.sku || "",
          quantity: condition.quantity,
          minStock: condition.minStock,
          message: condition.message,
          priority: condition.priority
        };
      });

      stockConditions.forEach(condition => {
        if (!condition.type) return;

        const activeAlertExists = updatedAlerts.some(
          alert =>
            alert.productId === condition.product.id &&
            alert.type === condition.type &&
            alert.status !== "Resolved"
        );

        if (activeAlertExists) return;

        const newAlert = {
          id: `ALR${Date.now()}-${condition.product.id}`,
          productId: condition.product.id,
          productName: condition.product.name,
          sku: condition.product.sku || "",
          type: condition.type,
          priority: condition.priority,
          message: condition.message,
          quantity: condition.quantity,
          minStock: condition.minStock,
          status: "Unread",
          createdAt: new Date().toISOString(),
          resolvedAt: null,
          dismissedAt: null
        };

        updatedAlerts = [newAlert, ...updatedAlerts];
      });

      return updatedAlerts;
    });
  }, [products]);

  // SALES MANAGEMENT

  // Create a new sales order
  const addSale = ({
    customerName,
    customerEmail = "",
    customerPhone = "",
    items,
    notes = "",
    createdBy = "User"
  }) => {
    if (!customerName?.trim()) {
      return {
        success: false,
        message: "Please enter the customer name."
      };
    }

    if (!Array.isArray(items) || items.length === 0) {
      return {
        success: false,
        message: "Please add at least one product."
      };
    }

    const productIds = items.map(item => item.productId);

    if (productIds.some(id => !id)) {
      return {
        success: false,
        message: "Please select a product for every item."
      };
    }

    if (new Set(productIds).size !== productIds.length) {
      return {
        success: false,
        message: "The same product cannot be added more than once."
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
          message: "One of the selected products was not found."
        };
      }

      if (!Number.isInteger(quantity) || quantity <= 0) {
        return {
          success: false,
          message: `Enter a valid quantity for ${product.name}.`
        };
      }

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return {
          success: false,
          message: `Enter a valid selling price for ${product.name}.`
        };
      }

      validatedItems.push({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        quantity,
        unitPrice,
        total: quantity * unitPrice
      });
    }

    const totalAmount = validatedItems.reduce(
      (total, item) => total + item.total,
      0
    );

    const sale = {
      id: `SAL${Date.now()}`,
      salesNumber: `SO-${Date.now()}`,
      customerName: customerName.trim(),
      customerEmail,
      customerPhone,
      items: validatedItems,
      totalAmount,
      notes,
      status: "Pending",
      createdBy,
      createdAt: new Date().toISOString(),
      completedAt: null
    };

    setSales(prev => [sale, ...prev]);

    return {
      success: true,
      sale
    };
  };


  // Complete a sales order and deduct stock
  const completeSale = (saleId, completedBy = "User") => {
    const sale = sales.find(item => item.id === saleId);

    if (!sale) {
      return {
        success: false,
        message: "Sales order not found."
      };
    }

    if (sale.status !== "Pending") {
      return {
        success: false,
        message: "Only pending sales can be completed."
      };
    }

    // Validate stock for every item before making changes
    for (const item of sale.items) {
      const product = products.find(
        product => product.id === item.productId
      );

      if (!product) {
        return {
          success: false,
          message: `${item.productName} no longer exists.`
        };
      }

      const availableStock = Number(product.quantity || 0);

      if (availableStock < item.quantity) {
        return {
          success: false,
          message: `Insufficient stock for ${product.name}. Available: ${availableStock}, Required: ${item.quantity}.`
        };
      }
    }

    // Calculate all stock movements
    const movements = sale.items.map(item => {
      const product = products.find(
        product => product.id === item.productId
      );

      const previousQuantity = Number(product.quantity || 0);
      const newQuantity = previousQuantity - item.quantity;

      return {
        id: `TRN${Date.now()}-${item.productId}`,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        type: "Stock Out",
        quantity: item.quantity,
        previousQuantity,
        newQuantity,
        reference: sale.salesNumber,
        note: `Sale completed for ${sale.customerName}`,
        performedBy: completedBy,
        date: new Date().toISOString()
      };
    });

    // Deduct stock
    setProducts(prev =>
      prev.map(product => {
        const movement = movements.find(
          item => item.productId === product.id
        );

        return movement
          ? { ...product, quantity: movement.newQuantity }
          : product;
      })
    );

    // Add transaction history
    setTransactions(prev => [...movements, ...prev]);

    // Update sales status
    setSales(prev =>
      prev.map(item =>
        item.id === saleId
          ? {
            ...item,
            status: "Completed",
            completedBy,
            completedAt: new Date().toISOString()
          }
          : item
      )
    );

    return {
      success: true,
      movements
    };
  };


  // Cancel a pending sales order
  const cancelSale = saleId => {
    const sale = sales.find(item => item.id === saleId);

    if (!sale) {
      return {
        success: false,
        message: "Sales order not found."
      };
    }

    if (sale.status !== "Pending") {
      return {
        success: false,
        message: "Only pending sales can be cancelled."
      };
    }

    setSales(prev =>
      prev.map(item =>
        item.id === saleId
          ? {
            ...item,
            status: "Cancelled",
            cancelledAt: new Date().toISOString()
          }
          : item
      )
    );

    return { success: true };
  };


  // Mark one alert as read
  const markAlertRead = alertId => {
    setAlerts(prev =>
      prev.map(alert =>
        alert.id === alertId && alert.status === "Unread"
          ? { ...alert, status: "Read" }
          : alert
      )
    );
  };

  // Mark all unread alerts as read
  const markAllAlertsRead = () => {
    setAlerts(prev =>
      prev.map(alert =>
        alert.status === "Unread"
          ? { ...alert, status: "Read" }
          : alert
      )
    );
  };

  // Dismiss an alert without deleting its history
  const dismissAlert = alertId => {
    setAlerts(prev =>
      prev.map(alert =>
        alert.id === alertId && alert.status !== "Resolved"
          ? {
              ...alert,
              status: "Dismissed",
              dismissedAt: new Date().toISOString()
            }
          : alert
      )
    );
  };



  return (
    <InventoryContext.Provider
      value={{
        products,
        setProducts,
        suppliers,
        setSuppliers,
        transactions,
        setTransactions,
        purchases,
        setPurchases,
        lowStockProducts,
        totalProducts,
        totalStock,
        stockValue,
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
        sales,
        setSales,
        addSale,
        completeSale,
        cancelSale,
        alerts,
        setAlerts,
        markAlertRead,
        markAllAlertsRead,
        dismissAlert
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const context = useContext(InventoryContext);

  if (!context) {
    throw new Error(
      "useInventory must be used inside InventoryProvider"
    );
  }

  return context;
}
