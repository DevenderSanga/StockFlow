
import { FiPackage, FiLayers, FiAlertTriangle, FiDollarSign } from "react-icons/fi";
import { useInventory } from "../../context/InventoryContext";

function Dashboard() {
  const {
    totalProducts,
    totalStock,
    stockValue,
    lowStockProducts,
    transactions
  } = useInventory();

  const stats = [
    { title: "Total Products", value: totalProducts, icon: FiPackage },
    { title: "Total Stock Units", value: totalStock, icon: FiLayers },
    { title: "Low Stock Items", value: lowStockProducts.length, icon: FiAlertTriangle },
    {
      title: "Stock Value",
      value: `₹${stockValue.toLocaleString("en-IN")}`,
      icon: FiDollarSign
    }
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p>Welcome to your inventory management workspace.</p>
      </div>

      <div className="stats-grid">
        {stats.map(item => {
          const Icon = item.icon;

          return (
            <div className="stat-card card" key={item.title}>
              <div className="stat-icon">
                <Icon />
              </div>
              <p>{item.title}</p>
              <h2>{item.value}</h2>
            </div>
          );
        })}
      </div>

      <div className="card dashboard-section">
        <h3>Recent Transactions</h3>

        <div className="simple-table">
          <div className="table-header">
            <span>Reference</span>
            <span>Product</span>
            <span>Type</span>
            <span>Quantity</span>
          </div>

          {transactions.slice(0, 5).map(item => (
            <div className="table-row" key={item.id}>
              <span>{item.reference}</span>
              <span>{item.product}</span>
              <span>{item.type}</span>
              <span>{item.quantity}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
