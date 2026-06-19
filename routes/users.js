const express = require('express');
const { Users, Orders, Products } = require('../db');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// GET /api/users - Get all users (Admin only)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    let users = Users.find({}).items;
    // Remove passwords from response
    users = users.map(({ password, ...rest }) => rest);
    users.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/users/stats - Get dashboard stats (Admin only)
router.get('/stats', protect, adminOnly, async (req, res) => {
  try {
    const totalUsers = Users.countDocuments();
    const totalProducts = Products.countDocuments();
    const totalOrders = Orders.countDocuments();

    // Calculate revenue from non-cancelled orders
    const allOrders = Orders.find({}).items;
    const totalRevenue = allOrders
      .filter(o => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + (o.totalPrice || 0), 0);

    // Recent orders with user data
    let recentOrders = [...allOrders]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5)
      .map(order => {
        const user = Users.findById(order.user);
        return { ...order, user: user ? { _id: user._id, name: user.name, email: user.email } : { name: 'Unknown', email: '' } };
      });

    // Orders by status
    const statusCounts = {};
    allOrders.forEach(o => {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    });
    const ordersByStatus = Object.entries(statusCounts).map(([_id, count]) => ({ _id, count }));

    res.json({
      success: true,
      stats: {
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
        recentOrders,
        ordersByStatus
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// DELETE /api/users/:id - Delete user (Admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const user = Users.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
