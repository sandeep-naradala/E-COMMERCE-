# NovaMart - E-Commerce Web Application

A full-stack e-commerce web application built with Node.js, Express, MongoDB, and vanilla JavaScript.

## Features

- 🛍️ **Product Catalog** - Browse products by category, search, sort, and filter
- 🛒 **Shopping Cart** - Add/remove items, update quantities, persistent cart
- 💳 **Checkout** - Multi-step checkout with shipping address and payment method
- 🔐 **User Authentication** - JWT-based login/register with role-based access
- 👤 **User Profiles** - Manage personal info and shipping address
- 📦 **Order Tracking** - View order history and status
- 🔧 **Admin Dashboard** - Manage products, orders, and users
- 📊 **Dashboard Stats** - Revenue, order count, user stats

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose ODM
- **Auth**: JWT (JSON Web Tokens) + bcrypt
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (SPA)
- **Design**: Premium dark theme with glassmorphism

## Quick Start

### Prerequisites
- Node.js (v18+)
- MongoDB (running locally or MongoDB Atlas)

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables (edit .env as needed)
# Default: MongoDB at localhost:27017/ecommerce

# Seed database with sample data
npm run seed

# Start the server
npm start
```

### Login Credentials (after seeding)

| Role  | Email              | Password  |
|-------|--------------------|-----------|
| Admin | admin@store.com    | admin123  |
| User  | john@example.com   | user123   |

### Access the application
Open http://localhost:5000 in your browser.

## API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user profile
- `PUT /api/auth/profile` - Update profile

### Products
- `GET /api/products` - List products (with search, filter, sort, pagination)
- `GET /api/products/:id` - Get product details
- `POST /api/products` - Create product (Admin)
- `PUT /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Admin)

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders/my` - Get user's orders
- `GET /api/orders/:id` - Get order details
- `GET /api/orders` - Get all orders (Admin)
- `PUT /api/orders/:id/status` - Update order status (Admin)

### Users
- `GET /api/users` - Get all users (Admin)
- `GET /api/users/stats` - Get dashboard stats (Admin)
- `DELETE /api/users/:id` - Delete user (Admin)

## Project Structure

```
e-commerce/
├── models/
│   ├── User.js          # User model (auth, roles)
│   ├── Product.js       # Product model (catalog)
│   └── Order.js         # Order model (tracking)
├── routes/
│   ├── auth.js          # Auth routes
│   ├── products.js      # Product CRUD routes
│   ├── orders.js        # Order management routes
│   └── users.js         # User management routes
├── middleware/
│   └── auth.js          # JWT auth middleware
├── public/
│   ├── index.html       # SPA frontend
│   ├── css/style.css    # Premium design system
│   └── js/app.js        # Frontend application
├── server.js            # Express server
├── seed.js              # Database seeder
├── .env                 # Environment config
└── package.json
```
