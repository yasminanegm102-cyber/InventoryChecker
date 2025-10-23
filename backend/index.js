require('dotenv').config();
const fs = require('fs');
console.log('ENV FILE EXISTS:', fs.existsSync('./.env'));
console.log('EMAIL_USER:', process.env.EMAIL_USER);
console.log('EMAIL_PASS:', process.env.EMAIL_PASS ? '***set***' : '***missing***');
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');
const nodemailer = require('nodemailer');
const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Ensure req.body is parsed for all HTTP methods (especially DELETE)
app.use((req, res, next) => {
  if (req.method === 'DELETE' && req.headers['content-type'] === 'application/json') {
    let data = '';
    req.on('data', chunk => { data += chunk; });
    req.on('end', () => {
      try {
        req.body = JSON.parse(data);
      } catch (e) {
        req.body = {};
      }
      next();
    });
  } else {
    next();
  }
});

// MySQL connection
const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'inventory_db',
});

db.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL:', err);
    return;
  }
  console.log('Connected to MySQL database');
});

// Configure nodemailer transporter (use your SMTP credentials)
let transporter;
if (process.env.NODE_ENV !== 'test') {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  // Verify nodemailer transporter at startup
  transporter.verify(function(error, success) {
    if (error) {
      console.error('Nodemailer transporter error:', error);
    } else {
      console.log('Nodemailer transporter is ready');
    }
  });
}

app.get('/', (req, res) => {
  res.send('Inventory Tracker Backend Running');
});

// --- User Registration (simple, no hashing for demo) ---
app.post('/api/register', (req, res) => {
  const { username, password, email } = req.body;
  // Username: 4-20 chars, letters/numbers/underscores only
  if (!username || !/^\w{4,20}$/.test(username)) {
    return res.status(400).json({ message: 'Username must be 4-20 characters and contain only letters, numbers, and underscores.' });
  }
  // Password: 8+ chars, at least one uppercase, one number, one special character
  if (!password || !/^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]).{8,}$/.test(password)) {
    return res.status(400).json({ message: 'Password must be at least 8 characters and include an uppercase letter, a number, and a special character.' });
  }
  // Email: basic format check
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: 'A valid email address is required.' });
  }
  db.query('INSERT INTO users (username, password, email) VALUES (?, ?, ?)', [username, password, email], (err, result) => {
    if (err) {
      return res.status(500).json({ message: 'Registration failed', error: err });
    }
    res.json({ message: 'User registered successfully' });
  });
});

// --- User Login (simple, no JWT for demo) ---
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  db.query('SELECT * FROM users WHERE username = ? AND password = ?', [username, password], (err, results) => {
    if (err) return res.status(500).json({ message: 'Login failed', error: err });
    if (results.length === 0) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ message: 'Login successful', user: results[0] });
  });
});

// --- User Management ---
app.get('/api/users', (req, res) => {
  db.query('SELECT id, username FROM users', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching users', error: err });
    res.json(results);
  });
});

// --- CRUD for Inventory Items ---
// Get all items
app.get('/api/items', (req, res) => {
  db.query('SELECT * FROM items', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching items', error: err });
    res.json(results);
  });
});

function sendLowStockEmail(item) {
  if (process.env.NODE_ENV === 'test') return; // skip in tests
  console.log('sendLowStockEmail called for item:', item);
  // Send only to yourself for testing
  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: process.env.EMAIL_USER, // send to yourself
    subject: `Low Stock Alert: ${item.name}`,
    text: `The item "${item.name}" is low on stock!\nCurrent quantity: ${item.quantity}\nMinimum stock: ${item.min_stock}`
  };
  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.error('Error sending low stock email:', error);
    } else {
      console.log('Low stock email sent:', info.response);
    }
  });
}

// Add or update item with category, supplier, brand
app.post('/api/items', (req, res) => {
  console.log('POST /api/items body:', req.body); // Debug log
  const { name, description, quantity, min_stock, category_id, supplier_id, brand_id, user_id } = req.body;
  db.query(
    'INSERT INTO items (name, description, quantity, min_stock, category_id, supplier_id, brand_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [name, description, quantity, min_stock, category_id, supplier_id, brand_id],
    (err, result) => {
      if (err) return res.status(500).json({ message: 'Error adding item', error: err });
      // Log stock movement
      db.query('INSERT INTO stock_movements (item_id, user_id, change_type, quantity_change, reason) VALUES (?, ?, ?, ?, ?)',
        [result.insertId, user_id || null, 'add', quantity, 'Initial stock'], () => {});
      // Log activity
      db.query('INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
        [user_id || null, 'add_item', `Added item ${name}`], () => {});
      // Check for low stock and send email
      if (Number(quantity) <= Number(min_stock)) {
        sendLowStockEmail({ name, quantity, min_stock });
      }
      res.json({ message: 'Item added', id: result.insertId });
    }
  );
});

app.put('/api/items/:id', (req, res) => {
  const { name, description, quantity, min_stock, category_id, supplier_id, brand_id, user_id } = req.body;
  db.query(
    'UPDATE items SET name=?, description=?, quantity=?, min_stock=?, category_id=?, supplier_id=?, brand_id=? WHERE id=?',
    [name, description, quantity, min_stock, category_id, supplier_id, brand_id, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: 'Error updating item', error: err });
      // Log stock movement
      db.query('INSERT INTO stock_movements (item_id, user_id, change_type, quantity_change, reason) VALUES (?, ?, ?, ?, ?)',
        [req.params.id, user_id || null, 'edit', quantity, 'Edit item'], () => {});
      // Log activity
      db.query('INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)',
        [user_id || null, 'edit_item', `Edited item ${name}`], () => {});
      // Check for low stock and send email
      if (Number(quantity) <= Number(min_stock)) {
        sendLowStockEmail({ name, quantity, min_stock });
      }
      res.json({ message: 'Item updated' });
    }
  );
});

// Delete item
app.delete('/api/items/:id', (req, res) => {
  console.log('DELETE /api/items/:id called. id:', req.params.id, 'body:', req.body, 'query:', req.query);
  let user_id = null;
  if (req.body && req.body.user_id) user_id = req.body.user_id;
  else if (req.query && req.query.user_id) user_id = req.query.user_id;
  db.query('SELECT name FROM items WHERE id=?', [req.params.id], (err, results) => {
    const itemName = results && results[0] ? results[0].name : '';
    db.beginTransaction(err => {
      if (err) {
        console.error('Error starting transaction:', err);
        return res.status(500).json({ message: 'Error starting transaction', error: err });
      }
      db.query('DELETE FROM stock_movements WHERE item_id=?', [req.params.id], (err, result) => {
        console.log('Deleted stock_movements:', result ? result.affectedRows : 'N/A');
        if (err) {
          return db.rollback(() => {
            console.error('Error deleting stock_movements:', err);
            res.status(500).json({ message: 'Error deleting stock movements', error: err });
          });
        }
        db.query('DELETE FROM items WHERE id=?', [req.params.id], (err, result2) => {
          console.log('Deleted item:', result2 ? result2.affectedRows : 'N/A');
          if (err) {
            return db.rollback(() => {
              console.error('Error deleting item:', err);
              res.status(500).json({ message: 'Error deleting item', error: err });
            });
          }
          db.query('INSERT INTO activity_logs (user_id, action, details) VALUES (?, ?, ?)', 
            [user_id, 'delete_item', `Deleted item ${itemName}`], () => {
              db.commit(commitErr => {
                if (commitErr) {
                  return db.rollback(() => {
                    console.error('Error committing transaction:', commitErr);
                    res.status(500).json({ message: 'Error committing transaction', error: commitErr });
                  });
                }
                res.json({ message: 'Item deleted' });
              });
            });
        });
      });
    });
  });
});

// --- Low Stock Alerts ---
app.get('/api/alerts', (req, res) => {
  db.query('SELECT * FROM items WHERE quantity <= min_stock', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching alerts', error: err });
    res.json(results);
  });
});

// --- Categories Management ---
app.get('/api/categories', (req, res) => {
  db.query('SELECT * FROM categories', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching categories', error: err });
    res.json(results);
  });
});

app.post('/api/categories', (req, res) => {
  db.query('INSERT INTO categories (name) VALUES (?)', [req.body.name], (err, result) => {
    if (err) return res.status(500).json({ message: 'Error adding category', error: err });
    res.json({ message: 'Category added', id: result.insertId });
  });
});

// --- Suppliers Management ---
app.get('/api/suppliers', (req, res) => {
  db.query('SELECT * FROM suppliers', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching suppliers', error: err });
    res.json(results);
  });
});

app.post('/api/suppliers', (req, res) => {
  db.query('INSERT INTO suppliers (name, contact_info) VALUES (?, ?)', [req.body.name, req.body.contact_info], (err, result) => {
    if (err) return res.status(500).json({ message: 'Error adding supplier', error: err });
    res.json({ message: 'Supplier added', id: result.insertId });
  });
});

// --- Brands Management ---
app.get('/api/brands', (req, res) => {
  db.query('SELECT * FROM brands', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching brands', error: err });
    res.json(results);
  });
});

app.post('/api/brands', (req, res) => {
  db.query('INSERT INTO brands (name) VALUES (?)', [req.body.name], (err, result) => {
    if (err) return res.status(500).json({ message: 'Error adding brand', error: err });
    res.json({ message: 'Brand added', id: result.insertId });
  });
});

// --- Stock Movements Log ---
app.get('/api/stock_movements', (req, res) => {
  db.query('SELECT * FROM stock_movements ORDER BY created_at DESC', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching stock movements', error: err });
    res.json(results);
  });
});

// --- Activity Log ---
app.get('/api/activity_logs', (req, res) => {
  db.query('SELECT * FROM activity_logs ORDER BY created_at DESC', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching activity logs', error: err });
    res.json(results);
  });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
}

module.exports = { app, db };
