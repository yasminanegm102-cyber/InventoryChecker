import React, { useState, useEffect } from 'react';
import logo from './7875876.png';
import './App.css';

const API_URL = 'http://localhost:5000/api';

const sidebarLinks = [
  { label: 'Dashboard', icon: '📊' },
  { label: 'Inventory', icon: '📦' },
  { label: 'Reports', icon: '📈' },
];

function App() {
  // Auth state
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ username: '', password: '', email: '' });
  const [authError, setAuthError] = useState('');

  // Inventory state
  const [items, setItems] = useState([]);
  const [itemForm, setItemForm] = useState({ name: '', description: '', quantity: 0, min_stock: 0, category_id: '', supplier_id: '', brand_id: '' });
  const [editingId, setEditingId] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [suppliersLoading, setSuppliersLoading] = useState(false);
  const [brands, setBrands] = useState([]);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [filter, setFilter] = useState({ category_id: '', supplier_id: '', brand_id: '' });
  const [stockMovements, setStockMovements] = useState([]);
  const [users, setUsers] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);

  // Notification settings state
  const [notificationSettings, setNotificationSettings] = useState(() => {
    const saved = localStorage.getItem('notificationSettings');
    return saved ? JSON.parse(saved) : { email: true };
  });
  const handleNotifChange = e => {
    setNotificationSettings(s => {
      const updated = { ...s, [e.target.name]: e.target.checked };
      localStorage.setItem('notificationSettings', JSON.stringify(updated));
      return updated;
    });
  };

  // Active page state
  const [activePage, setActivePage] = useState('Dashboard');

  // Dashboard widgets state
  const defaultWidgets = [
    { key: 'totalQuantity', label: 'Qty', sub: 'TO BE PACKED' },
    { key: 'totalItems', label: 'Items', sub: 'IN INVENTORY' },
    { key: 'lowStockCount', label: 'Low Stock', sub: 'ALERTS' }
  ];
  const [widgetPrefs, setWidgetPrefs] = useState(() => {
    const saved = localStorage.getItem('dashboardWidgets');
    return saved ? JSON.parse(saved) : defaultWidgets.map(w => w.key);
  });
  const [showWidgetModal, setShowWidgetModal] = useState(false);
  const handleWidgetPrefChange = key => {
    setWidgetPrefs(prefs =>
      prefs.includes(key) ? prefs.filter(k => k !== key) : [...prefs, key]
    );
  };
  useEffect(() => {
    localStorage.setItem('dashboardWidgets', JSON.stringify(widgetPrefs));
  }, [widgetPrefs]);

  // Fetch items, alerts, and dropdown data on login
  useEffect(() => {
    if (user) {
      fetchItems();
      fetchAlerts();
      fetchCategories();
      fetchSuppliers();
      fetchBrands();
    }
  }, [user]);

  useEffect(() => {
    if (user && activePage === 'Stock Log') {
      fetchStockMovements();
    }
    if (user && activePage === 'User Management') fetchUsers();
    if (user && activePage === 'Activity Log') fetchActivityLogs();
  }, [user, activePage]);

  const fetchCategories = async () => {
    setCategoriesLoading(true);
    const res = await fetch(API_URL + '/categories');
    const data = await res.json();
    setCategories(data);
    setCategoriesLoading(false);
    console.log('Fetched categories:', data);
  };
  const fetchSuppliers = async () => {
    setSuppliersLoading(true);
    const res = await fetch(API_URL + '/suppliers');
    const data = await res.json();
    setSuppliers(data);
    setSuppliersLoading(false);
    console.log('Fetched suppliers:', data);
  };
  const fetchBrands = async () => {
    setBrandsLoading(true);
    const res = await fetch(API_URL + '/brands');
    const data = await res.json();
    setBrands(data);
    setBrandsLoading(false);
    console.log('Fetched brands:', data);
  };
  const fetchStockMovements = async () => {
    const res = await fetch(API_URL + '/stock_movements');
    setStockMovements(await res.json());
  };
  const fetchUsers = async () => {
    const res = await fetch(API_URL + '/users');
    let data = await res.json();
    if (!Array.isArray(data)) data = [];
    setUsers(data);
  };
  const fetchActivityLogs = async () => {
    const res = await fetch(API_URL + '/activity_logs');
    setActivityLogs(await res.json());
  };

  // Auth handlers
  const handleAuthChange = e => setAuthForm({ ...authForm, [e.target.name]: e.target.value });
  const handleAuthSubmit = async e => {
    e.preventDefault();
    setAuthError('');
    const endpoint = authMode === 'login' ? '/login' : '/register';
    const body = authMode === 'register' ? authForm : { username: authForm.username, password: authForm.password };
    const res = await fetch(API_URL + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (res.ok && authMode === 'login') setUser(data.user);
    else if (res.ok) setAuthMode('login');
    else setAuthError(data.message || 'Error');
  };

  // Inventory handlers
  const fetchItems = async () => {
    const res = await fetch(API_URL + '/items');
    setItems(await res.json());
  };
  const fetchAlerts = async () => {
    const res = await fetch(API_URL + '/alerts');
    setAlerts(await res.json());
  };
  const handleItemChange = e => setItemForm({ ...itemForm, [e.target.name]: e.target.value });
  const handleItemSubmit = async e => {
    e.preventDefault();
    const method = editingId ? 'PUT' : 'POST';
    const url = API_URL + '/items' + (editingId ? `/${editingId}` : '');
    const body = { ...itemForm, user_id: user?.id };
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (res.ok) {
      setItemForm({ name: '', description: '', quantity: 0, min_stock: 0, category_id: '', supplier_id: '', brand_id: '' });
      setEditingId(null);
      fetchItems();
      fetchAlerts();
    }
  };
  const handleEdit = item => {
    setEditingId(item.id);
    setItemForm({
      name: item.name,
      description: item.description,
      quantity: item.quantity,
      min_stock: item.min_stock,
      category_id: item.category_id || '',
      supplier_id: item.supplier_id || '',
      brand_id: item.brand_id || ''
    });
  };
  const handleDelete = async id => {
    console.log('Attempting to delete item with id:', id, 'user_id:', user?.id);
    try {
      const res = await fetch(API_URL + `/items/${id}?user_id=${user?.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!res.ok) {
        const err = await res.text();
        console.error('Delete failed:', res.status, err);
        alert('Delete failed: ' + err);
      } else {
        console.log('Delete successful for item id:', id);
        fetchItems();
        fetchAlerts();
      }
    } catch (error) {
      console.error('Delete request error:', error);
      alert('Delete request error: ' + error);
    }
  };
  const handleLogout = () => setUser(null);

  // Dashboard summary
  const totalItems = items.length;
  const totalQuantity = items.reduce((sum, item) => sum + Number(item.quantity), 0);
  const lowStockCount = alerts.length;

  // Filtered items for inventory table
  const filteredItems = items.filter(item =>
    (!filter.category_id || String(item.category_id) === String(filter.category_id)) &&
    (!filter.supplier_id || String(item.supplier_id) === String(filter.supplier_id)) &&
    (!filter.brand_id || String(item.brand_id) === String(filter.brand_id))
  );

  // UI
  if (!user) {
    return (
      <div className="auth-bg">
        <div className="auth-container pro">
          <img src={logo} alt="Inventory Logo" className="logo-img" />
          <h2 style={{ color: '#2563eb', marginBottom: 8 }}>{authMode === 'login' ? 'Login' : 'Register'}</h2>
          <form onSubmit={handleAuthSubmit}>
            <input name="username" placeholder="Username" value={authForm.username} onChange={handleAuthChange} required />
            {authMode === 'register' && (
              <input name="email" type="email" placeholder="Email" value={authForm.email} onChange={handleAuthChange} required />
            )}
            <input name="password" type="password" placeholder="Password" value={authForm.password} onChange={handleAuthChange} required />
            <button type="submit">{authMode === 'login' ? 'Login' : 'Register'}</button>
          </form>
          <button className="switch-btn" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
            {authMode === 'login' ? 'Create an account' : 'Back to login'}
          </button>
          {authError && <p style={{ color: '#e11d48', marginTop: 8 }}>{authError}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="main-bg dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <img src={logo} alt="Inventory Logo" className="sidebar-logo" />
          <span className="sidebar-title">Inventory</span>
        </div>
        <nav className="sidebar-nav">
          {sidebarLinks.map(link => (
            <div
              key={link.label}
              className={`sidebar-link${activePage === link.label ? ' active' : ''}`}
              onClick={() => setActivePage(link.label)}
            >
              <span className="sidebar-icon">{link.icon}</span>
              <span>{link.label}</span>
            </div>
          ))}
          <div
            className={`sidebar-link${activePage === 'Stock Log' ? ' active' : ''}`}
            onClick={() => setActivePage('Stock Log')}
          >
            <span className="sidebar-icon">📝</span>
            <span>Stock Log</span>
          </div>
          <div
            className={`sidebar-link${activePage === 'User Management' ? ' active' : ''}`}
            onClick={() => setActivePage('User Management')}
          >
            <span className="sidebar-icon">👤</span>
            <span>User Management</span>
          </div>
          <div
            className={`sidebar-link${activePage === 'Activity Log' ? ' active' : ''}`}
            onClick={() => setActivePage('Activity Log')}
          >
            <span className="sidebar-icon">📋</span>
            <span>Activity Log</span>
          </div>
          <div
            className={`sidebar-link${activePage === 'Notification Settings' ? ' active' : ''}`}
            onClick={() => setActivePage('Notification Settings')}
          >
            <span className="sidebar-icon">🔔</span>
            <span>Notification Settings</span>
          </div>
        </nav>
      </aside>
      <main className="dashboard-main">
        <header className="header-bar dashboard-header">
          <div className="header-left">
            <span className="brand-title">{activePage}</span>
          </div>
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </header>
        {activePage === 'Dashboard' && (
          <>
            <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '24px 32px 0 32px' }}>
              <button onClick={() => setShowWidgetModal(true)} style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 16px', fontWeight: 600, cursor: 'pointer' }}>Customize Widgets</button>
            </div>
            <div className="dashboard-cards-row">
              {widgetPrefs.includes('totalQuantity') && (
                <div className="dashboard-card">
                  <div className="dashboard-card-value">{totalQuantity}</div>
                  <div className="dashboard-card-label">Qty<br /><span className="dashboard-card-sub">TO BE PACKED</span></div>
                </div>
              )}
              {widgetPrefs.includes('totalItems') && (
                <div className="dashboard-card">
                  <div className="dashboard-card-value">{totalItems}</div>
                  <div className="dashboard-card-label">Items<br /><span className="dashboard-card-sub">IN INVENTORY</span></div>
                </div>
              )}
              {widgetPrefs.includes('lowStockCount') && (
                <div className="dashboard-card">
                  <div className="dashboard-card-value">{lowStockCount}</div>
                  <div className="dashboard-card-label">Low Stock<br /><span className="dashboard-card-sub">ALERTS</span></div>
                </div>
              )}
            </div>
            {showWidgetModal && (
              <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: '#0008', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ background: '#fff', borderRadius: 12, padding: 32, minWidth: 320, boxShadow: '0 4px 24px #2563eb22' }}>
                  <h3>Customize Dashboard Widgets</h3>
                  <form>
                    {defaultWidgets.map(w => (
                      <div key={w.key} style={{ marginBottom: 12 }}>
                        <label>
                          <input
                            type="checkbox"
                            checked={widgetPrefs.includes(w.key)}
                            onChange={() => handleWidgetPrefChange(w.key)}
                          />{' '}
                          {w.label} <span style={{ color: '#64748b', fontSize: 13 }}>({w.sub})</span>
                        </label>
                      </div>
                    ))}
                  </form>
                  <button style={{ marginTop: 16, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 16px', fontWeight: 600, cursor: 'pointer' }} onClick={() => setShowWidgetModal(false)}>Close</button>
                </div>
              </div>
            )}
            <div className="dashboard-panels">
              <section className="dashboard-panel">
                <h3>Product Details</h3>
                <div className="product-details">
                  <div className="product-detail-row"><span className="low-stock-label">Low Stock Items</span> <span className="low-stock-value">{lowStockCount}</span></div>
                  <div className="product-detail-row"><span>All Items</span> <span>{totalItems}</span></div>
                  <div className="product-detail-row"><span>Total Quantity</span> <span>{totalQuantity}</span></div>
                </div>
                <ul className="alerts-list">
                  {alerts.length === 0 && <li className="no-alert">No low stock items.</li>}
                  {alerts.map(item => (
                    <li key={item.id} className="alert-item">{item.name} is low on stock! (Qty: {item.quantity})</li>
                  ))}
                </ul>
              </section>
            </div>
          </>
        )}
        {activePage === 'Inventory' && (
          <div className="dashboard-panels inventory-layout">
            <section className="dashboard-panel inventory-panel">
              <h3>Inventory Items</h3>
              {/* Filter controls */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
                <select name="category_id" value={filter.category_id} onChange={e => setFilter(f => ({ ...f, category_id: e.target.value }))}>
                  <option value="">All Categories</option>
                  {categoriesLoading ? <option disabled>Loading...</option> : null}
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select name="supplier_id" value={filter.supplier_id} onChange={e => setFilter(f => ({ ...f, supplier_id: e.target.value }))}>
                  <option value="">All Suppliers</option>
                  {suppliersLoading ? <option disabled>Loading...</option> : null}
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select name="brand_id" value={filter.brand_id} onChange={e => setFilter(f => ({ ...f, brand_id: e.target.value }))}>
                  <option value="">All Brands</option>
                  {brandsLoading ? <option disabled>Loading...</option> : null}
                  {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <button onClick={() => setFilter({ category_id: '', supplier_id: '', brand_id: '' })} style={{ marginLeft: 8 }}>Clear</button>
              </div>
              <div className="inventory-table-wrapper">
                <table className="items-table inventory-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Description</th>
                      <th>Quantity</th>
                      <th>Min Stock</th>
                      <th>Category</th>
                      <th>Supplier</th>
                      <th>Brand</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map(item => (
                      <tr key={item.id} className={item.quantity <= item.min_stock ? 'low-stock-row' : ''}>
                        <td>{item.name}</td>
                        <td>{item.description}</td>
                        <td>{item.quantity}</td>
                        <td>{item.min_stock}</td>
                        <td>{categories.find(c => c.id === item.category_id)?.name || ''}</td>
                        <td>{suppliers.find(s => s.id === item.supplier_id)?.name || ''}</td>
                        <td>{brands.find(b => b.id === item.brand_id)?.name || ''}</td>
                        <td>
                          <button className="edit-btn" onClick={() => handleEdit(item)}>Edit</button>
                          <button className="delete-btn" onClick={() => handleDelete(item.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="dashboard-panel inventory-panel add-item-panel">
              <h3>{editingId ? 'Edit Item' : 'Add Item'}</h3>
              <form onSubmit={handleItemSubmit} className="item-form">
                <input name="name" placeholder="Name" value={itemForm.name} onChange={handleItemChange} required />
                <input name="description" placeholder="Description" value={itemForm.description || ''} onChange={handleItemChange} />
                <input name="quantity" type="number" placeholder="Quantity" value={itemForm.quantity} onChange={handleItemChange} required />
                <input name="min_stock" type="number" placeholder="Min Stock" value={itemForm.min_stock} onChange={handleItemChange} required />
                <select name="category_id" value={itemForm.category_id} onChange={handleItemChange} required>
                  <option value="">Select Category</option>
                  {categoriesLoading ? <option disabled>Loading...</option> : null}
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <select name="supplier_id" value={itemForm.supplier_id} onChange={handleItemChange} required>
                  <option value="">Select Supplier</option>
                  {suppliersLoading ? <option disabled>Loading...</option> : null}
                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select name="brand_id" value={itemForm.brand_id} onChange={handleItemChange} required>
                  <option value="">Select Brand</option>
                  {brandsLoading ? <option disabled>Loading...</option> : null}
                  {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <button type="submit">{editingId ? 'Update' : 'Add'}</button>
                {editingId && <button type="button" className="cancel-btn" onClick={() => { setEditingId(null); setItemForm({ name: '', description: '', quantity: 0, min_stock: 0, category_id: '', supplier_id: '', brand_id: '' }); }}>Cancel</button>}
              </form>
            </section>
          </div>
        )}
        {activePage === 'Stock Log' && (
          <div className="dashboard-panels">
            <section className="dashboard-panel">
              <h3>Stock Movement Log</h3>
              <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                <table className="items-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Item ID</th>
                      <th>User ID</th>
                      <th>Type</th>
                      <th>Qty Change</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stockMovements.length === 0 && <tr><td colSpan="6">No stock movements found.</td></tr>}
                    {stockMovements.map(mov => (
                      <tr key={mov.id}>
                        <td>{new Date(mov.created_at).toLocaleString()}</td>
                        <td>{mov.item_id}</td>
                        <td>{mov.user_id || '-'}</td>
                        <td>{mov.change_type}</td>
                        <td>{mov.quantity_change}</td>
                        <td>{mov.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
        {activePage === 'User Management' && (
          <div className="dashboard-panels">
            <section className="dashboard-panel">
              <h3>User Management</h3>
              <table className="items-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Username</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 && <tr><td colSpan="2">No users found.</td></tr>}
                  {(Array.isArray(users) ? users : []).map(u => (
                    <tr key={u.id}>
                      <td>{u.id}</td>
                      <td>{u.username}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}
        {activePage === 'Activity Log' && (
          <div className="dashboard-panels">
            <section className="dashboard-panel">
              <h3>Activity Log</h3>
              <div style={{ maxHeight: 400, overflowY: 'auto' }}>
                <table className="items-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>User ID</th>
                      <th>Action</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activityLogs.length === 0 && <tr><td colSpan="4">No activity logs found.</td></tr>}
                    {activityLogs.map(log => (
                      <tr key={log.id}>
                        <td>{new Date(log.created_at).toLocaleString()}</td>
                        <td>{log.user_id || '-'}</td>
                        <td>{log.action}</td>
                        <td>{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
        {activePage === 'Notification Settings' && (
          <div className="dashboard-panels">
            <section className="dashboard-panel">
              <h3>Notification Settings</h3>
              <form>
                <div style={{ marginBottom: 16 }}>
                  <label>
                    <input type="checkbox" name="email" checked={notificationSettings.email} onChange={handleNotifChange} /> Email Notifications
                  </label>
                </div>
              </form>
              <div style={{ color: '#64748b', fontSize: 13, marginTop: 12 }}>
                (Notification preferences are saved locally. Backend integration can be added for real delivery.)
              </div>
            </section>
          </div>
        )}
        {activePage === 'Reports' && (
          <div className="dashboard-panels">
            <section className="dashboard-panel">
              <h3>Inventory Summary Report</h3>
              <div style={{ marginBottom: 16 }}>
                <div><b>Total Items:</b> {items.length}</div>
                <div><b>Total Quantity:</b> {items.reduce((sum, item) => sum + Number(item.quantity), 0)}</div>
                <div><b>Low Stock Items:</b> {alerts.length}</div>
              </div>
              <table className="items-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Quantity</th>
                    <th>Min Stock</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(item => (
                    <tr key={item.id} className={item.quantity <= item.min_stock ? 'low-stock-row' : ''}>
                      <td>{item.name}</td>
                      <td>{item.quantity}</td>
                      <td>{item.min_stock}</td>
                      <td>{item.quantity <= item.min_stock ? <span style={{ color: '#e11d48', fontWeight: 600 }}>Low Stock</span> : 'OK'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
