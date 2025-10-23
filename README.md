# Inventory Management System

A full-stack inventory management application built with React and Node.js/Express, featuring real-time stock tracking, automated email notifications, and comprehensive reporting.

## 📋 Features

- **Inventory Management**: Add, edit, delete, and track inventory items
- **Stock Monitoring**: Real-time stock level tracking with minimum stock alerts
- **Categories & Organization**: Organize items by categories, suppliers, and brands
- **Stock Movement History**: Complete audit trail of all inventory changes
- **Sales Tracking**: Record and analyze sales data
- **Email Notifications**: Automated alerts for low stock levels
- **Activity Logging**: Track all user actions and system events

## 🛠️ Tech Stack

### Frontend
- React 19.1.0
- React Scripts 5.0.1
- Testing Library (React, Jest-DOM, User Event)

### Backend
- Node.js with Express 5.1.0
- MySQL2 for database connectivity
- Nodemailer for email notifications
- CORS for cross-origin requests
- dotenv for environment configuration

### Testing
- Jest for unit testing
- Supertest for API testing

## 📁 Project Structure

```
.
├── backend/              # Node.js/Express backend
│   ├── index.js         # Main server file
│   ├── schema.sql       # Database schema
│   ├── .env.example     # Environment variables template
│   └── __tests__/       # Backend tests
├── frontend/            # React frontend
│   ├── src/            # Source files
│   ├── public/         # Static assets
│   └── package.json    # Frontend dependencies
└── README.md           # This file
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- MySQL Server
- npm or yarn package manager

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd "final project"
   ```

2. **Set up the database**
   ```bash
   # Log into MySQL
   mysql -u root -p
   
   # Run the schema file
   source backend/schema.sql
   ```

3. **Configure backend environment**
   ```bash
   cd backend
   cp .env.example .env
   # Edit .env with your configuration
   ```

   Update the `.env` file with your settings:
   ```
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=inventory_db
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_gmail_app_password
   ```

4. **Install backend dependencies**
   ```bash
   npm install
   ```

5. **Install frontend dependencies**
   ```bash
   cd ../frontend
   npm install
   ```

### Running the Application

1. **Start the backend server**
   ```bash
   cd backend
   node index.js
   ```
   The backend will run on `http://localhost:5000`

2. **Start the frontend development server**
   ```bash
   cd frontend
   npm start
   ```
   The frontend will run on `http://localhost:3000`

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test
```

### Frontend Tests
```bash
cd frontend
npm test
```

## 📊 Database Schema

The application uses the following main tables:

- **items**: Core inventory items with quantity, cost, and stock levels
- **categories**: Product categories
- **suppliers**: Supplier information
- **brands**: Brand information
- **stock_movements**: Audit log of all inventory changes
- **sales**: Sales transaction records
- **activity_logs**: System activity tracking

## 🔒 Environment Variables

| Variable | Description |
|----------|-------------|
| `PORT` | Backend server port (default: 5000) |
| `DB_HOST` | MySQL database host |
| `DB_USER` | MySQL username |
| `DB_PASSWORD` | MySQL password |
| `DB_NAME` | Database name (inventory_db) |
| `EMAIL_USER` | Email address for notifications |
| `EMAIL_PASS` | Email app password for Gmail |

## 📧 Email Notifications

The system sends automated email notifications when:
- Stock levels fall below minimum threshold
- Items are out of stock
- Critical inventory events occur

Configure your Gmail account to use app-specific passwords for email functionality.

## 🤝 Contributing

This is a university final project. For any questions or suggestions, please contact the project team.

## 📝 License

ISC

## 👥 Authors

Software Engineering Final Project - Term 10

---

**Note**: Make sure to never commit your `.env` file to version control. Use `.env.example` as a template.
