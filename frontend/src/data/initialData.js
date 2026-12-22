
export const initialProducts = [
  {
    id: "PRD001",
    name: "Wireless Keyboard",
    sku: "ELEC-001",
    category: "Electronics",
    supplier: "Tech Supplies",
    quantity: 45,
    minStock: 10,
    price: 1200,
    status: "Active"
  },
  {
    id: "PRD002",
    name: "Wireless Mouse",
    sku: "ELEC-002",
    category: "Electronics",
    supplier: "Tech Supplies",
    quantity: 8,
    minStock: 15,
    price: 650,
    status: "Active"
  },
  {
    id: "PRD003",
    name: "Office Chair",
    sku: "FURN-001",
    category: "Furniture",
    supplier: "Office World",
    quantity: 32,
    minStock: 10,
    price: 4500,
    status: "Active"
  },
  {
    id: "PRD004",
    name: "A4 Paper Pack",
    sku: "STAT-001",
    category: "Stationery",
    supplier: "Paper House",
    quantity: 5,
    minStock: 20,
    price: 250,
    status: "Active"
  },
  {
    id: "PRD005",
    name: "LED Monitor",
    sku: "ELEC-003",
    category: "Electronics",
    supplier: "Tech Supplies",
    quantity: 24,
    minStock: 8,
    price: 8500,
    status: "Active"
  }
];

export const initialSuppliers = [
  {
    id: "SUP001",
    name: "Tech Supplies",
    contact: "9876543210",
    email: "tech@example.com",
    address: "Hyderabad"
  },
  {
    id: "SUP002",
    name: "Office World",
    contact: "9876543211",
    email: "office@example.com",
    address: "Warangal"
  },
  {
    id: "SUP003",
    name: "Paper House",
    contact: "9876543212",
    email: "paper@example.com",
    address: "Hyderabad"
  }
];

export const initialTransactions = [
  {
    id: "TRX001",
    product: "Wireless Keyboard",
    type: "Stock In",
    quantity: 20,
    date: "2026-11-20",
    reference: "PUR-001"
  },
  {
    id: "TRX002",
    product: "Wireless Mouse",
    type: "Stock Out",
    quantity: 5,
    date: "2026-11-21",
    reference: "SAL-001"
  },
  {
    id: "TRX003",
    product: "Office Chair",
    type: "Stock In",
    quantity: 10,
    date: "2026-11-22",
    reference: "PUR-002"
  }
];
