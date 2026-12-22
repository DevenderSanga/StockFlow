
import { useMemo, useState } from "react";
import { useInventory } from "../context/InventoryContext";
import {
  FiBarChart2,
  FiBox,
  FiDownload,
  FiPackage,
  FiShoppingCart,
  FiTrendingDown,
  FiTrendingUp,
  FiAlertTriangle,
  FiCalendar
} from "react-icons/fi";
import "../styles/reports.css";

const currency = value =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(value) || 0);

const number = value =>
  new Intl.NumberFormat("en-IN").format(Number(value) || 0);

const formatDate = value => {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
};

const getTransactionProduct = transaction =>
  transaction.productName || transaction.product || "Unknown product";

const getTransactionDate = transaction =>
  transaction.date || transaction.createdAt || "";

const isWithinDateRange = (value, from, to) => {
  if (!value) return !from && !to;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return false;

  if (from) {
    const start = new Date(`${from}T00:00:00`);
    if (date < start) return false;
  }

  if (to) {
    const end = new Date(`${to}T23:59:59.999`);
    if (date > end) return false;
  }

  return true;
};

function downloadCSV(filename, headers, rows) {
  const escapeCSV = value => {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
  };

  const content = [
    headers.map(escapeCSV).join(","),
    ...rows.map(row => row.map(escapeCSV).join(","))
  ].join("\n");

  const blob = new Blob(["\uFEFF" + content], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export default function Reports() {
  const {
    products,
    suppliers,
    transactions,
    purchases,
    sales,
    lowStockProducts
  } = useInventory();

  const [reportType, setReportType] = useState("inventory");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");

  const outOfStockProducts = useMemo(
    () => products.filter(product => Number(product.quantity || 0) <= 0),
    [products]
  );

  const totalUnits = useMemo(
    () =>
      products.reduce(
        (total, product) => total + Number(product.quantity || 0),
        0
      ),
    [products]
  );

  const inventoryValue = useMemo(
    () =>
      products.reduce(
        (total, product) =>
          total +
          Number(product.quantity || 0) * Number(product.price || 0),
        0
      ),
    [products]
  );

  const filteredTransactions = useMemo(
    () =>
      transactions.filter(transaction =>
        isWithinDateRange(
          getTransactionDate(transaction),
          dateFrom,
          dateTo
        )
      ),
    [transactions, dateFrom, dateTo]
  );

  const filteredPurchases = useMemo(
    () =>
      purchases.filter(purchase =>
        isWithinDateRange(purchase.createdAt, dateFrom, dateTo)
      ),
    [purchases, dateFrom, dateTo]
  );

  const filteredSales = useMemo(
    () =>
      sales.filter(sale =>
        isWithinDateRange(sale.createdAt, dateFrom, dateTo)
      ),
    [sales, dateFrom, dateTo]
  );

  const movementSummary = useMemo(() => {
    const stockIn = filteredTransactions
      .filter(item => item.type === "Stock In")
      .reduce((total, item) => total + Number(item.quantity || 0), 0);

    const stockOut = filteredTransactions
      .filter(item => item.type === "Stock Out")
      .reduce((total, item) => total + Number(item.quantity || 0), 0);

    return {
      stockIn,
      stockOut,
      net: stockIn - stockOut
    };
  }, [filteredTransactions]);

  const purchaseSummary = useMemo(() => {
    const received = filteredPurchases.filter(
      item => item.status === "Received"
    );

    return {
      count: filteredPurchases.length,
      received: received.length,
      pending: filteredPurchases.filter(
        item => item.status === "Pending"
      ).length,
      cancelled: filteredPurchases.filter(
        item => item.status === "Cancelled"
      ).length,
      amount: received.reduce(
        (total, item) => total + Number(item.totalAmount || 0),
        0
      )
    };
  }, [filteredPurchases]);

  const salesSummary = useMemo(() => {
    const completed = filteredSales.filter(
      item => item.status === "Completed"
    );

    return {
      count: filteredSales.length,
      completed: completed.length,
      pending: filteredSales.filter(
        item => item.status === "Pending"
      ).length,
      cancelled: filteredSales.filter(
        item => item.status === "Cancelled"
      ).length,
      amount: completed.reduce(
        (total, item) => total + Number(item.totalAmount || 0),
        0
      )
    };
  }, [filteredSales]);

  const reportRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    const matches = values =>
      values.some(value =>
        String(value ?? "").toLowerCase().includes(query)
      );

    if (reportType === "inventory") {
      return products
        .filter(product =>
          matches([
            product.name,
            product.sku,
            product.category,
            product.supplier
          ])
        )
        .map(product => ({
          cells: [
            product.name,
            product.sku || "—",
            product.category || "—",
            product.supplier || "—",
            number(product.quantity),
            number(product.minStock),
            currency(product.price),
            currency(
              Number(product.quantity || 0) *
              Number(product.price || 0)
            ),
            Number(product.quantity || 0) <= 0
              ? "Out of Stock"
              : Number(product.quantity || 0) <=
                  Number(product.minStock || 0)
                ? "Low Stock"
                : "In Stock"
          ]
        }));
    }

    if (reportType === "stock") {
      return products
        .filter(product =>
          matches([
            product.name,
            product.sku,
            product.category,
            product.supplier
          ])
        )
        .map(product => ({
          cells: [
            product.name,
            product.sku || "—",
            product.category || "—",
            number(product.quantity),
            number(product.minStock),
            number(Number(product.quantity || 0) - Number(product.minStock || 0)),
            Number(product.quantity || 0) <= 0
              ? "Out of Stock"
              : Number(product.quantity || 0) <=
                  Number(product.minStock || 0)
                ? "Low Stock"
                : "Healthy"
          ]
        }));
    }

    if (reportType === "purchases") {
      return filteredPurchases
        .filter(purchase =>
          matches([
            purchase.purchaseNumber,
            purchase.supplierName,
            purchase.status,
            purchase.createdBy
          ])
        )
        .map(purchase => ({
          cells: [
            purchase.purchaseNumber || purchase.id,
            purchase.supplierName || "—",
            formatDate(purchase.createdAt),
            number(
              (purchase.items || []).reduce(
                (total, item) => total + Number(item.quantity || 0),
                0
              )
            ),
            currency(purchase.totalAmount),
            purchase.status || "—",
            purchase.createdBy || "—"
          ]
        }));
    }

    if (reportType === "sales") {
      return filteredSales
        .filter(sale =>
          matches([
            sale.salesNumber,
            sale.customerName,
            sale.customerEmail,
            sale.status,
            sale.createdBy
          ])
        )
        .map(sale => ({
          cells: [
            sale.salesNumber || sale.id,
            sale.customerName || "—",
            formatDate(sale.createdAt),
            number(
              (sale.items || []).reduce(
                (total, item) => total + Number(item.quantity || 0),
                0
              )
            ),
            currency(sale.totalAmount),
            sale.status || "—",
            sale.createdBy || "—"
          ]
        }));
    }

    if (reportType === "movements") {
      return filteredTransactions
        .filter(transaction =>
          matches([
            getTransactionProduct(transaction),
            transaction.sku,
            transaction.type,
            transaction.reference,
            transaction.performedBy,
            transaction.note
          ])
        )
        .map(transaction => ({
          cells: [
            getTransactionProduct(transaction),
            transaction.sku || "—",
            transaction.type || "—",
            number(transaction.quantity),
            transaction.previousQuantity ?? "—",
            transaction.newQuantity ?? "—",
            transaction.reference || "—",
            formatDate(getTransactionDate(transaction)),
            transaction.performedBy || "—"
          ]
        }));
    }

    if (reportType === "lowstock") {
      return lowStockProducts
        .filter(product =>
          matches([
            product.name,
            product.sku,
            product.category,
            product.supplier
          ])
        )
        .map(product => ({
          cells: [
            product.name,
            product.sku || "—",
            product.category || "—",
            product.supplier || "—",
            number(product.quantity),
            number(product.minStock),
            number(
              Math.max(
                0,
                Number(product.minStock || 0) -
                Number(product.quantity || 0)
              )
            ),
            Number(product.quantity || 0) <= 0
              ? "Out of Stock"
              : "Low Stock"
          ]
        }));
    }

    return [];
  }, [
    reportType,
    products,
    filteredPurchases,
    filteredSales,
    filteredTransactions,
    lowStockProducts,
    search
  ]);

  const reportConfig = {
    inventory: {
      title: "Inventory Valuation Report",
      description: "Current product quantities and estimated inventory value.",
      headers: [
        "Product",
        "SKU",
        "Category",
        "Supplier",
        "Quantity",
        "Minimum Stock",
        "Unit Price",
        "Total Value",
        "Status"
      ],
      filename: "stockflow-inventory-report.csv"
    },
    stock: {
      title: "Stock Summary Report",
      description: "A summary of available stock and minimum stock levels.",
      headers: [
        "Product",
        "SKU",
        "Category",
        "Available Stock",
        "Minimum Stock",
        "Difference",
        "Status"
      ],
      filename: "stockflow-stock-summary.csv"
    },
    purchases: {
      title: "Purchase Report",
      description: "Purchase orders, suppliers, quantities and order statuses.",
      headers: [
        "Purchase Number",
        "Supplier",
        "Order Date",
        "Total Units",
        "Amount",
        "Status",
        "Created By"
      ],
      filename: "stockflow-purchase-report.csv"
    },
    sales: {
      title: "Sales Report",
      description: "Sales orders, customers, quantities and order statuses.",
      headers: [
        "Sales Number",
        "Customer",
        "Order Date",
        "Total Units",
        "Amount",
        "Status",
        "Created By"
      ],
      filename: "stockflow-sales-report.csv"
    },
    movements: {
      title: "Stock Movement Report",
      description: "A record of stock received, sold and manually adjusted.",
      headers: [
        "Product",
        "SKU",
        "Movement",
        "Quantity",
        "Previous Stock",
        "New Stock",
        "Reference",
        "Date",
        "Performed By"
      ],
      filename: "stockflow-stock-movements.csv"
    },
    lowstock: {
      title: "Low Stock Report",
      description: "Products that have reached or fallen below their minimum stock.",
      headers: [
        "Product",
        "SKU",
        "Category",
        "Supplier",
        "Available Stock",
        "Minimum Stock",
        "Units Needed",
        "Status"
      ],
      filename: "stockflow-low-stock-report.csv"
    }
  };

  const currentReport = reportConfig[reportType];

  const handleExport = () => {
    downloadCSV(
      currentReport.filename,
      currentReport.headers,
      reportRows.map(row => row.cells)
    );
  };

  const clearFilters = () => {
    setDateFrom("");
    setDateTo("");
    setSearch("");
  };

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Understand your inventory, purchases, sales and stock movements.</p>
        </div>

        <button
          className="report-export-btn"
          onClick={handleExport}
          disabled={reportRows.length === 0}
        >
          <FiDownload />
          Export CSV
        </button>
      </div>

      <div className="report-overview-grid">
        <div className="report-overview-card">
          <div className="report-card-icon purple">
            <FiBox />
          </div>
          <div>
            <span>Total Products</span>
            <h2>{number(products.length)}</h2>
            <small>Products in your catalog</small>
          </div>
        </div>

        <div className="report-overview-card">
          <div className="report-card-icon blue">
            <FiPackage />
          </div>
          <div>
            <span>Total Stock Units</span>
            <h2>{number(totalUnits)}</h2>
            <small>Units currently available</small>
          </div>
        </div>

        <div className="report-overview-card">
          <div className="report-card-icon green">
            <FiTrendingUp />
          </div>
          <div>
            <span>Inventory Value</span>
            <h2>{currency(inventoryValue)}</h2>
            <small>Based on current product prices</small>
          </div>
        </div>

        <div className="report-overview-card">
          <div className="report-card-icon orange">
            <FiAlertTriangle />
          </div>
          <div>
            <span>Low / Out of Stock</span>
            <h2>{number(lowStockProducts.length)}</h2>
            <small>
              {number(outOfStockProducts.length)} out of stock
            </small>
          </div>
        </div>
      </div>

      <div className="report-activity-grid">
        <div className="report-activity-card">
          <div className="report-activity-icon green">
            <FiTrendingUp />
          </div>
          <div>
            <span>Stock In</span>
            <h3>{number(movementSummary.stockIn)} units</h3>
            <small>Within selected date range</small>
          </div>
        </div>

        <div className="report-activity-card">
          <div className="report-activity-icon red">
            <FiTrendingDown />
          </div>
          <div>
            <span>Stock Out</span>
            <h3>{number(movementSummary.stockOut)} units</h3>
            <small>Within selected date range</small>
          </div>
        </div>

        <div className="report-activity-card">
          <div className="report-activity-icon blue">
            <FiShoppingCart />
          </div>
          <div>
            <span>Received Purchases</span>
            <h3>{currency(purchaseSummary.amount)}</h3>
            <small>{purchaseSummary.received} received orders</small>
          </div>
        </div>

        <div className="report-activity-card">
          <div className="report-activity-icon purple">
            <FiBarChart2 />
          </div>
          <div>
            <span>Completed Sales</span>
            <h3>{currency(salesSummary.amount)}</h3>
            <small>{salesSummary.completed} completed orders</small>
          </div>
        </div>
      </div>

      <div className="reports-filter-card">
        <div className="reports-filter-heading">
          <div>
            <h3>Generate Report</h3>
            <p>Choose a report and refine the results.</p>
          </div>
          <button className="report-clear-btn" onClick={clearFilters}>
            Clear filters
          </button>
        </div>

        <div className="reports-filter-controls">
          <div className="report-filter-field report-type-field">
            <label htmlFor="reportType">Report type</label>
            <select
              id="reportType"
              value={reportType}
              onChange={event => setReportType(event.target.value)}
            >
              <option value="inventory">Inventory Valuation</option>
              <option value="stock">Stock Summary</option>
              <option value="purchases">Purchase Report</option>
              <option value="sales">Sales Report</option>
              <option value="movements">Stock Movements</option>
              <option value="lowstock">Low Stock Report</option>
            </select>
          </div>

          <div className="report-filter-field">
            <label htmlFor="reportFrom">
              <FiCalendar /> From date
            </label>
            <input
              id="reportFrom"
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={event => setDateFrom(event.target.value)}
            />
          </div>

          <div className="report-filter-field">
            <label htmlFor="reportTo">
              <FiCalendar /> To date
            </label>
            <input
              id="reportTo"
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={event => setDateTo(event.target.value)}
            />
          </div>

          <div className="report-filter-field report-search-field">
            <label htmlFor="reportSearch">Search</label>
            <input
              id="reportSearch"
              type="search"
              placeholder="Search report..."
              value={search}
              onChange={event => setSearch(event.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="reports-table-card">
        <div className="reports-table-heading">
          <div>
            <h3>{currentReport.title}</h3>
            <p>{currentReport.description}</p>
          </div>

          <span className="report-result-count">
            {number(reportRows.length)} records
          </span>
        </div>

        <div className="reports-table-wrapper">
          <table className="reports-table">
            <thead>
              <tr>
                {currentReport.headers.map((header, index) => (
                  <th key={`${header}-${index}`}>{header}</th>
                ))}
              </tr>
            </thead>

            <tbody>
              {reportRows.length > 0 ? (
                reportRows.map((row, rowIndex) => (
                  <tr key={rowIndex}>
                    {row.cells.map((cell, cellIndex) => {
                      const isStatus =
                        currentReport.headers[cellIndex] === "Status";

                      return (
                        <td key={cellIndex}>
                          {isStatus ? (
                            <span
                              className={`report-status status-${String(cell)
                                .toLowerCase()
                                .replaceAll(" ", "-")}`}
                            >
                              {cell}
                            </span>
                          ) : (
                            cell
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={currentReport.headers.length}
                    className="report-empty"
                  >
                    <FiBarChart2 />
                    <strong>No report data found</strong>
                    <span>Try changing your filters or search term.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="reports-table-footer">
          Showing {number(reportRows.length)} records
          <button
            className="report-footer-export"
            onClick={handleExport}
            disabled={reportRows.length === 0}
          >
            <FiDownload />
            Download this report
          </button>
        </div>
      </div>
    </div>
  );
}
