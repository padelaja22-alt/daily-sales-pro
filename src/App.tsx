import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Download, 
  Printer, 
  Moon, 
  Sun, 
  LogOut, 
  ChevronRight, 
  ChevronDown,
  Settings,
  Save,
  Clock,
  Package,
  TrendingUp,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import { cn, formatCurrency } from './lib/utils';
import { Product, SalesEntry, DailyRecord, AuthState, ProductSale } from './types';

// --- Components ---

const Input = ({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input
    className={cn(
      "flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:ring-offset-slate-950 dark:placeholder:text-slate-400",
      className
    )}
    {...props}
  />
);

const Button = ({ className, variant = 'primary', size = 'default', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost', size?: 'default' | 'icon' }) => {
  const variants = {
    primary: "bg-blue-600 text-white hover:bg-blue-700",
    secondary: "bg-emerald-600 text-white hover:bg-emerald-700",
    danger: "bg-red-600 text-white hover:bg-red-700",
    ghost: "bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800",
  };
  const sizes = {
    default: "px-4 py-2",
    icon: "p-2",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
};

// --- Main App ---

export default function App() {
  const [auth, setAuth] = useState<AuthState>(() => {
    const saved = localStorage.getItem('auth');
    return saved ? JSON.parse(saved) : { isAuthenticated: false, businessName: '', attendantName: '' };
  });

  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('theme') === 'dark');
  const [activeTab, setActiveTab] = useState<'daily' | 'history' | 'inventory'>('daily');
  
  const [history, setHistory] = useState<DailyRecord[]>(() => {
    const saved = localStorage.getItem('sales_history');
    return saved ? JSON.parse(saved) : [];
  });

  // Daily Record State
  const [record, setRecord] = useState<DailyRecord>(() => {
    const saved = localStorage.getItem('current_record');
    if (saved) return JSON.parse(saved);
    
    return {
      id: Date.now().toString(),
      date: format(new Date(), 'yyyy-MM-dd'),
      businessName: '',
      attendantName: '',
      entries: [],
      products: [
        { id: '1', name: 'Big Am Cola', unitPrice: 500 },
        { id: '2', name: 'Small Am Cola', unitPrice: 300 },
        { id: '3', name: 'Malt', unitPrice: 600 },
        { id: '4', name: 'Coke', unitPrice: 400 },
      ]
    };
  });

  const [collapsedProducts, setCollapsedProducts] = useState<Record<string, boolean>>({});

  useEffect(() => {
    localStorage.setItem('sales_history', JSON.stringify(history));
  }, [history]);

  const saveDay = () => {
    if (record.entries.length === 0) {
      alert("No entries to save!");
      return;
    }
    if (confirm("Are you sure you want to save and clear today's record?")) {
      setHistory(prev => [record, ...prev]);
      setRecord({
        id: Date.now().toString(),
        date: format(new Date(), 'yyyy-MM-dd'),
        businessName: auth.businessName,
        attendantName: auth.attendantName,
        entries: [],
        products: record.products
      });
      alert("Record saved to history!");
    }
  };

  useEffect(() => {
    localStorage.setItem('auth', JSON.stringify(auth));
  }, [auth]);

  useEffect(() => {
    localStorage.setItem('current_record', JSON.stringify(record));
  }, [record]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const businessName = formData.get('businessName') as string;
    const attendantName = formData.get('attendantName') as string;
    
    if (businessName && attendantName) {
      setAuth({ isAuthenticated: true, businessName, attendantName });
      setRecord(prev => ({ ...prev, businessName, attendantName }));
    }
  };

  const handleLogout = () => {
    setAuth({ isAuthenticated: false, businessName: '', attendantName: '' });
  };

  const addEntry = () => {
    const newEntry: SalesEntry = {
      id: Date.now().toString(),
      time: format(new Date(), 'hh:mm a'),
      productSales: record.products.reduce((acc, p) => {
        acc[p.id] = { open: 0, sold: 0, balance: 0 };
        return acc;
      }, {} as Record<string, ProductSale>)
    };
    setRecord(prev => ({ ...prev, entries: [...prev.entries, newEntry] }));
  };

  const updateEntry = (entryId: string, productId: string, field: keyof ProductSale, value: number) => {
    setRecord(prev => ({
      ...prev,
      entries: prev.entries.map(entry => {
        if (entry.id !== entryId) return entry;
        const currentSale = entry.productSales[productId] || { open: 0, sold: 0, balance: 0 };
        const updatedSale = { ...currentSale, [field]: value };
        
        // Auto-calculate balance
        if (field === 'open' || field === 'sold') {
          updatedSale.balance = updatedSale.open - updatedSale.sold;
        }
        
        return {
          ...entry,
          productSales: { ...entry.productSales, [productId]: updatedSale }
        };
      })
    }));
  };

  const removeEntry = (id: string) => {
    setRecord(prev => ({ ...prev, entries: prev.entries.filter(e => e.id !== id) }));
  };

  const addProduct = () => {
    const name = prompt("Enter product name:");
    const price = Number(prompt("Enter unit price:", "0"));
    if (name) {
      const newProduct: Product = { id: Date.now().toString(), name, unitPrice: price };
      setRecord(prev => ({
        ...prev,
        products: [...prev.products, newProduct],
        entries: prev.entries.map(entry => ({
          ...entry,
          productSales: { ...entry.productSales, [newProduct.id]: { open: 0, sold: 0, balance: 0 } }
        }))
      }));
    }
  };

  const exportToExcel = () => {
    const data = record.entries.map(entry => {
      const row: any = { Time: entry.time };
      record.products.forEach(p => {
        const sale = entry.productSales[p.id] || { open: 0, sold: 0, balance: 0 };
        row[`${p.name} (Open)`] = sale.open;
        row[`${p.name} (Sold)`] = sale.sold;
        row[`${p.name} (Bal)`] = sale.balance;
      });
      return row;
    });

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sales");
    XLSX.writeFile(wb, `Sales_Record_${record.date}.xlsx`);
  };

  const toggleCollapse = (productId: string) => {
    setCollapsedProducts(prev => ({ ...prev, [productId]: !prev[productId] }));
  };

  // --- Calculations ---
  const totals: Record<string, { sold: number, revenue: number }> = record.products.reduce((acc, p) => {
    const productTotalSold = record.entries.reduce((sum, e) => sum + (e.productSales[p.id]?.sold || 0), 0);
    const productRevenue = productTotalSold * p.unitPrice;
    acc[p.id] = { sold: productTotalSold, revenue: productRevenue };
    return acc;
  }, {} as Record<string, { sold: number, revenue: number }>);

  const grandTotalRevenue = Object.values(totals).reduce((sum, t) => sum + t.revenue, 0);
  const grandTotalSold = Object.values(totals).reduce((sum, t) => sum + t.sold, 0);

  if (!auth.isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-blue-950 p-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md bg-white rounded-xl shadow-xl p-8 border border-slate-100"
        >
          <div className="text-center mb-8">
            <div className="bg-blue-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="text-blue-700 w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Daily Sales Pro</h1>
            <p className="text-slate-600">Sign in to manage your records</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Business Name</label>
              <Input name="businessName" placeholder="e.g. Divine Grace Stores" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Attendant Name</label>
              <Input name="attendantName" placeholder="Enter your name" required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <Input type="password" placeholder="••••••••" defaultValue="admin" />
            </div>
            <Button type="submit" className="w-full py-6 text-lg font-semibold bg-blue-700 hover:bg-blue-800 text-white">
              Login
            </Button>
          </form>
          <p className="mt-6 text-center text-xs text-slate-400">
            Default password is "admin" for this demo.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* --- Navigation --- */}
      <nav className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-[1600px] mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 p-2 rounded-lg">
              <TrendingUp className="text-white w-5 h-5" />
            </div>
            <h2 className="font-bold text-lg hidden md:block">{auth.businessName}</h2>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setDarkMode(!darkMode)}>
              {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 mx-2" />
            <div className="flex items-center gap-3 mr-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium leading-none">{auth.attendantName}</p>
                <p className="text-xs text-slate-500 mt-1">Sales Attendant</p>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                <User className="w-4 h-4" />
              </div>
            </div>
            <Button variant="ghost" onClick={handleLogout} className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </nav>

      <main className="max-w-[1600px] mx-auto p-4 md:p-6 space-y-6">
        {/* --- Header Section --- */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">Daily Sales Record</h1>
            <p className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              {format(new Date(record.date), 'EEEE, MMMM do, yyyy')}
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2 no-print">
            <Button variant="ghost" onClick={() => setActiveTab(activeTab === 'daily' ? 'history' : 'daily')}>
              {activeTab === 'daily' ? 'View History' : 'Back to Today'}
            </Button>
            <Button variant="ghost" onClick={() => window.print()}>
              <Printer className="w-4 h-4 mr-2" />
              Print Sheet
            </Button>
            <Button variant="ghost" onClick={exportToExcel}>
              <Download className="w-4 h-4 mr-2" />
              Export Excel
            </Button>
            {activeTab === 'daily' && (
              <>
                <Button variant="secondary" onClick={saveDay}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Day
                </Button>
                <Button onClick={addEntry}>
                  <Plus className="w-4 h-4 mr-2" />
                  New Entry
                </Button>
              </>
            )}
          </div>
        </div>

        {activeTab === 'history' ? (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Past Records</h2>
            {history.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 p-12 text-center rounded-xl border border-slate-200 dark:border-slate-800">
                <p className="text-slate-500">No history found.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {history.map(h => (
                  <div key={h.id} className="bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-lg">{format(new Date(h.date), 'MMMM do, yyyy')}</h3>
                      <p className="text-sm text-slate-500">Attendant: {h.attendantName}</p>
                      <p className="text-sm text-slate-500">{h.entries.length} entries recorded</p>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" onClick={() => {
                        const data = h.entries.map(entry => {
                          const row: any = { Time: entry.time };
                          h.products.forEach(p => {
                            const sale = entry.productSales[p.id] || { open: 0, sold: 0, balance: 0 };
                            row[`${p.name} (Open)`] = sale.open;
                            row[`${p.name} (Sold)`] = sale.sold;
                            row[`${p.name} (Bal)`] = sale.balance;
                          });
                          return row;
                        });
                        const ws = XLSX.utils.json_to_sheet(data);
                        const wb = XLSX.utils.book_new();
                        XLSX.utils.book_append_sheet(wb, ws, "Sales");
                        XLSX.writeFile(wb, `Sales_Record_${h.date}.xlsx`);
                      }}>
                        <Download className="w-4 h-4 mr-2" />
                        Export
                      </Button>
                      <Button variant="danger" size="icon" onClick={() => {
                        if (confirm("Delete this record permanently?")) {
                          setHistory(prev => prev.filter(item => item.id !== h.id));
                        }
                      }}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* --- Summary Cards --- */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Revenue</p>
            <h3 className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">{formatCurrency(grandTotalRevenue)}</h3>
          </div>
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total Units Sold</p>
            <h3 className="text-2xl font-bold mt-1 text-blue-600 dark:text-blue-400">{grandTotalSold} units</h3>
          </div>
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Active Products</p>
            <h3 className="text-2xl font-bold mt-1">{record.products.length} categories</h3>
          </div>
          <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Last Entry</p>
            <h3 className="text-2xl font-bold mt-1">{record.entries.length > 0 ? record.entries[record.entries.length - 1].time : '--:--'}</h3>
          </div>
        </div>

        {/* --- Main Table --- */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg overflow-hidden">
          <div className="overflow-x-auto table-container">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                  <th className="p-4 text-left font-semibold sticky left-0 bg-slate-50 dark:bg-slate-800 z-20 w-32">Time</th>
                  {record.products.map(product => (
                    <th 
                      key={product.id} 
                      colSpan={collapsedProducts[product.id] ? 1 : 3}
                      className={cn(
                        "p-4 text-center border-l border-slate-200 dark:border-slate-800 transition-all",
                        collapsedProducts[product.id] ? "w-20" : "min-w-[240px]"
                      )}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <span className="truncate max-w-[150px]">{product.name}</span>
                        <button 
                          onClick={() => toggleCollapse(product.id)}
                          className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded no-print"
                        >
                          {collapsedProducts[product.id] ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        </button>
                      </div>
                      <div className="text-[10px] font-normal text-slate-500 mt-1">
                        {formatCurrency(product.unitPrice)} / unit
                      </div>
                    </th>
                  ))}
                  <th className="p-4 text-center border-l border-slate-200 dark:border-slate-800 font-semibold w-20 no-print">Actions</th>
                </tr>
                <tr className="bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-200 dark:border-slate-800">
                  <th className="p-2 sticky left-0 bg-slate-50 dark:bg-slate-800 z-20"></th>
                  {record.products.map(product => (
                    collapsedProducts[product.id] ? (
                      <th key={`${product.id}-col`} className="p-2 text-[10px] uppercase tracking-wider font-bold text-blue-600 border-l border-slate-200 dark:border-slate-800">Sold</th>
                    ) : (
                      <React.Fragment key={product.id}>
                        <th className="p-2 text-[10px] uppercase tracking-wider font-bold text-slate-500 border-l border-slate-200 dark:border-slate-800">Open</th>
                        <th className="p-2 text-[10px] uppercase tracking-wider font-bold text-blue-600 border-l border-slate-100 dark:border-slate-800/50">Sold</th>
                        <th className="p-2 text-[10px] uppercase tracking-wider font-bold text-emerald-600 border-l border-slate-100 dark:border-slate-800/50">Bal</th>
                      </React.Fragment>
                    )
                  ))}
                  <th className="no-print"></th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {record.entries.map((entry, idx) => (
                    <motion.tr 
                      key={entry.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-colors"
                    >
                      <td className="p-2 sticky left-0 bg-white dark:bg-slate-900 z-10">
                        <input
                          type="text"
                          value={entry.time}
                          onChange={(e) => {
                            const newTime = e.target.value;
                            setRecord(prev => ({
                              ...prev,
                              entries: prev.entries.map(ent => ent.id === entry.id ? { ...ent, time: newTime } : ent)
                            }));
                          }}
                          className="w-full bg-transparent border-none focus:ring-0 text-xs font-medium"
                        />
                      </td>
                      {record.products.map(product => {
                        const sale = entry.productSales[product.id] || { open: 0, sold: 0, balance: 0 };
                        return collapsedProducts[product.id] ? (
                          <td key={product.id} className="p-1 border-l border-slate-200 dark:border-slate-800 text-center">
                            <input
                              type="number"
                              value={sale.sold || ''}
                              onChange={(e) => updateEntry(entry.id, product.id, 'sold', Number(e.target.value))}
                              className="w-full bg-transparent border-none focus:ring-0 text-center text-xs font-bold text-blue-600"
                            />
                          </td>
                        ) : (
                          <React.Fragment key={product.id}>
                            <td className="p-1 border-l border-slate-200 dark:border-slate-800">
                              <input
                                type="number"
                                value={sale.open || ''}
                                onChange={(e) => updateEntry(entry.id, product.id, 'open', Number(e.target.value))}
                                className="w-full bg-transparent border-none focus:ring-0 text-center text-xs"
                              />
                            </td>
                            <td className="p-1 border-l border-slate-100 dark:border-slate-800/50 bg-blue-50/30 dark:bg-blue-900/10">
                              <input
                                type="number"
                                value={sale.sold || ''}
                                onChange={(e) => updateEntry(entry.id, product.id, 'sold', Number(e.target.value))}
                                className="w-full bg-transparent border-none focus:ring-0 text-center text-xs font-bold text-blue-600"
                              />
                            </td>
                            <td className="p-1 border-l border-slate-100 dark:border-slate-800/50 text-center text-xs font-medium text-emerald-600">
                              {sale.balance}
                            </td>
                          </React.Fragment>
                        );
                      })}
                      <td className="p-2 text-center border-l border-slate-200 dark:border-slate-800 no-print">
                        <button 
                          onClick={() => removeEntry(entry.id)}
                          className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
                {record.entries.length === 0 && (
                  <tr>
                    <td colSpan={record.products.length * 3 + 2} className="p-12 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-2">
                        <Package className="w-8 h-8 opacity-20" />
                        <p>No entries yet. Click "New Entry" to start recording.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
              {/* --- Footer Summary --- */}
              <tfoot className="bg-slate-50 dark:bg-slate-800/50 font-bold">
                <tr className="border-t-2 border-slate-200 dark:border-slate-800">
                  <td className="p-4 sticky left-0 bg-slate-50 dark:bg-slate-800 z-20">TOTALS</td>
                  {record.products.map(product => {
                    const productTotalSold = record.entries.reduce((sum, e) => sum + (e.productSales[product.id]?.sold || 0), 0);
                    const openingStock = record.entries.length > 0 ? record.entries[0].productSales[product.id]?.open || 0 : 0;
                    const closingStock = record.entries.length > 0 ? record.entries[record.entries.length - 1].productSales[product.id]?.balance || 0 : 0;
                    
                    return collapsedProducts[product.id] ? (
                      <td key={product.id} className="p-4 text-center border-l border-slate-200 dark:border-slate-800 text-blue-600">
                        {productTotalSold}
                      </td>
                    ) : (
                      <React.Fragment key={product.id}>
                        <td className="p-4 text-center border-l border-slate-200 dark:border-slate-800 text-slate-500">{openingStock}</td>
                        <td className="p-4 text-center border-l border-slate-100 dark:border-slate-800/50 text-blue-600">{productTotalSold}</td>
                        <td className="p-4 text-center border-l border-slate-100 dark:border-slate-800/50 text-emerald-600">{closingStock}</td>
                      </React.Fragment>
                    );
                  })}
                  <td className="no-print"></td>
                </tr>
                <tr className="border-t border-slate-200 dark:border-slate-800">
                  <td className="p-4 sticky left-0 bg-slate-50 dark:bg-slate-800 z-20">REVENUE</td>
                  {record.products.map(product => (
                    <td 
                      key={product.id} 
                      colSpan={collapsedProducts[product.id] ? 1 : 3}
                      className="p-4 text-center border-l border-slate-200 dark:border-slate-800 text-emerald-600"
                    >
                      {formatCurrency(totals[product.id]?.revenue || 0)}
                    </td>
                  ))}
                  <td className="no-print"></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* --- Inventory Management --- */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 no-print">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-slate-400" />
              <h2 className="text-xl font-bold">Product Inventory</h2>
            </div>
            <Button variant="secondary" onClick={addProduct}>
              <Plus className="w-4 h-4 mr-2" />
              Add Product
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {record.products.map(product => (
              <div key={product.id} className="p-4 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{product.name}</span>
                  <button 
                    onClick={() => {
                      if (confirm(`Remove ${product.name}?`)) {
                        setRecord(prev => ({
                          ...prev,
                          products: prev.products.filter(p => p.id !== product.id)
                        }));
                      }
                    }}
                    className="text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Price:</span>
                  <input
                    type="number"
                    value={product.unitPrice}
                    onChange={(e) => {
                      const newPrice = Number(e.target.value);
                      setRecord(prev => ({
                        ...prev,
                        products: prev.products.map(p => p.id === product.id ? { ...p, unitPrice: newPrice } : p)
                      }));
                    }}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-1 text-sm w-24"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
          </>
        )}
      </main>

      {/* --- Footer --- */}
      <footer className="mt-12 py-8 border-t border-slate-200 dark:border-slate-800 text-center text-slate-500 text-sm no-print">
        <p>© {new Date().getFullYear()} Daily Sales Pro • Built for SMEs</p>
      </footer>
    </div>
  );
}
