const express = require('express');
const { Orders, Products, Users, loadDB } = require('../db');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// POST /api/orders - Create new order
router.post('/', protect, async (req, res) => {
  try {
    const { orderItems, shippingAddress, paymentMethod } = req.body;

    if (!orderItems || orderItems.length === 0) {
      return res.status(400).json({ success: false, message: 'No order items' });
    }

    let itemsPrice = 0;
    const populatedItems = [];

    for (const item of orderItems) {
      const product = Products.findById(item.product);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product not found: ${item.product}` });
      }
      if (product.stock < item.quantity) {
        return res.status(400).json({ success: false, message: `Insufficient stock for ${product.name}` });
      }

      populatedItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        quantity: item.quantity
      });

      itemsPrice += product.price * item.quantity;

      // Reduce stock
      Products.findByIdAndUpdate(product._id, { stock: product.stock - item.quantity });
    }

    const taxPrice = Math.round(itemsPrice * 0.18 * 100) / 100;
    const shippingPrice = itemsPrice > 500 ? 0 : 50;
    const totalPrice = Math.round((itemsPrice + taxPrice + shippingPrice) * 100) / 100;

    const order = Orders.create({
      user: req.user._id,
      orderItems: populatedItems,
      shippingAddress,
      paymentMethod: paymentMethod || 'COD',
      paymentStatus: 'Pending',
      itemsPrice,
      taxPrice,
      shippingPrice,
      totalPrice,
      status: 'Processing'
    });

    res.status(201).json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/orders/my - Get logged in user's orders
router.get('/my', protect, async (req, res) => {
  try {
    let orders = Orders.find({ user: req.user._id }).items;
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, orders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/orders/:id - Get order by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const order = Orders.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Populate user
    const user = Users.findById(order.user);
    const populatedOrder = { ...order, user: user ? { _id: user._id, name: user.name, email: user.email } : order.user };

    if (order.user !== req.user._id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, order: populatedOrder });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/orders - Get all orders (Admin only)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    
    let query = {};
    if (status) query.status = status;

    let orders = Orders.find(query).items;
    orders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Populate users
    orders = orders.map(order => {
      const user = Users.findById(order.user);
      return { ...order, user: user ? { _id: user._id, name: user.name, email: user.email } : { name: 'Unknown', email: '' } };
    });

    const total = orders.length;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    orders = orders.slice((pageNum - 1) * limitNum, pageNum * limitNum);

    res.json({ success: true, orders, total, page: pageNum, pages: Math.ceil(total / limitNum) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/orders/:id/status - Update order status (Admin only)
router.put('/:id/status', protect, adminOnly, async (req, res) => {
  try {
    const order = Orders.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const updateData = { status: req.body.status };
    if (req.body.status === 'Delivered') {
      updateData.deliveredAt = new Date().toISOString();
      updateData.paymentStatus = 'Paid';
    }

    const updated = Orders.findByIdAndUpdate(req.params.id, updateData);
    res.json({ success: true, order: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
