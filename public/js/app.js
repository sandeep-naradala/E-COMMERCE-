// ==========================================
// NovaMart - E-Commerce Application
// ==========================================

const API = '';  // Same origin
let currentUser = null;
let token = localStorage.getItem('token') || null;
let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let currentPage = 'home';
let searchTimeout = null;
let selectedCategory = 'All';
let productPage = 1;

// ==========================================
// API Utility
// ==========================================
async function api(endpoint, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  try {
    const res = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: { ...headers, ...options.headers }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Something went wrong');
    return data;
  } catch (error) {
    if (error.message.includes('Failed to fetch')) {
      throw new Error('Cannot connect to server. Make sure MongoDB is running and try again.');
    }
    throw error;
  }
}

// ==========================================
// Toast Notifications
// ==========================================
function showToast(message, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <span class="toast-icon">${icons[type]}</span>
    <span class="toast-message">${message}</span>
    <span class="toast-close" onclick="this.parentElement.remove()">✕</span>
  `;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

// ==========================================
// Navigation
// ==========================================
function navigateTo(page) {
  // Auth check for protected pages
  if ((page === 'orders' || page === 'admin') && !currentUser) {
    showToast('Please login first', 'warning');
    showAuthModal('login');
    return;
  }
  if (page === 'admin' && currentUser?.role !== 'admin') {
    showToast('Admin access only', 'error');
    return;
  }

  currentPage = page;

  // Hide all pages
  document.querySelectorAll('.page-view').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  // Show selected page
  const pageEl = document.getElementById(`${page}Page`);
  if (pageEl) pageEl.classList.add('active');

  const navLink = document.querySelector(`.nav-link[data-page="${page}"]`);
  if (navLink) navLink.classList.add('active');

  // Load page data
  window.scrollTo(0, 0);
  switch (page) {
    case 'home': loadFeaturedProducts(); break;
    case 'shop': loadProducts(); break;
    case 'orders': loadMyOrders(); break;
    case 'admin': loadAdminDashboard(); break;
  }
}

// ==========================================
// Auth Functions
// ==========================================
function showAuthModal(type) {
  document.getElementById('authModal').classList.add('show');
  switchAuthForm(type);
}

function switchAuthForm(type) {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const title = document.getElementById('authModalTitle');

  if (type === 'login') {
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
    title.textContent = 'Sign In';
  } else {
    loginForm.style.display = 'none';
    registerForm.style.display = 'block';
    title.textContent = 'Create Account';
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    updateAuthUI();
    closeModal('authModal');
    showToast(`Welcome back, ${currentUser.name}!`, 'success');
    document.getElementById('loginForm').reset();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function handleRegister(e) {
  e.preventDefault();
  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const password = document.getElementById('registerPassword').value;

  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password })
    });

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    updateAuthUI();
    closeModal('authModal');
    showToast(`Welcome, ${currentUser.name}! 🎉`, 'success');
    document.getElementById('registerForm').reset();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('token');
  updateAuthUI();
  navigateTo('home');
  showToast('Logged out successfully', 'info');
}

function updateAuthUI() {
  const authButtons = document.getElementById('authButtons');
  const userMenuWrapper = document.getElementById('userMenuWrapper');
  const ordersNavLink = document.getElementById('ordersNavLink');
  const adminNavLink = document.getElementById('adminNavLink');

  if (currentUser) {
    authButtons.style.display = 'none';
    userMenuWrapper.style.display = 'block';
    document.getElementById('userDisplayName').textContent = currentUser.name.split(' ')[0];
    document.getElementById('userAvatarInitial').textContent = currentUser.name.charAt(0).toUpperCase();
    ordersNavLink.style.display = 'inline-flex';
    adminNavLink.style.display = currentUser.role === 'admin' ? 'inline-flex' : 'none';
  } else {
    authButtons.style.display = 'block';
    userMenuWrapper.style.display = 'none';
    ordersNavLink.style.display = 'none';
    adminNavLink.style.display = 'none';
  }
}

async function checkAuth() {
  if (!token) return;
  try {
    const data = await api('/api/auth/me');
    currentUser = data.user;
    updateAuthUI();
  } catch {
    token = null;
    localStorage.removeItem('token');
    updateAuthUI();
  }
}

// User Menu
function toggleUserMenu() {
  document.getElementById('userDropdown').classList.toggle('show');
}

function closeUserMenu() {
  document.getElementById('userDropdown').classList.remove('show');
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
  if (!e.target.closest('.user-menu-btn') && !e.target.closest('#userDropdown')) {
    closeUserMenu();
  }
});

// ==========================================
// Profile
// ==========================================
async function showProfileModal() {
  if (!currentUser) return;
  try {
    const data = await api('/api/auth/me');
    const user = data.user;
    document.getElementById('profileName').value = user.name || '';
    document.getElementById('profileEmail').value = user.email || '';
    document.getElementById('profilePhone').value = user.phone || '';
    document.getElementById('profileStreet').value = user.address?.street || '';
    document.getElementById('profileCity').value = user.address?.city || '';
    document.getElementById('profileState').value = user.address?.state || '';
    document.getElementById('profileZip').value = user.address?.zipCode || '';
    document.getElementById('profileCountry').value = user.address?.country || 'India';
    document.getElementById('profileModal').classList.add('show');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function handleProfileUpdate(e) {
  e.preventDefault();
  try {
    const data = await api('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify({
        name: document.getElementById('profileName').value,
        phone: document.getElementById('profilePhone').value,
        address: {
          street: document.getElementById('profileStreet').value,
          city: document.getElementById('profileCity').value,
          state: document.getElementById('profileState').value,
          zipCode: document.getElementById('profileZip').value,
          country: document.getElementById('profileCountry').value
        }
      })
    });

    currentUser = data.user;
    updateAuthUI();
    closeModal('profileModal');
    showToast('Profile updated!', 'success');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ==========================================
// Products
// ==========================================
const categories = [
  { name: 'All', icon: '🏷️' },
  { name: 'Electronics', icon: '📱' },
  { name: 'Clothing', icon: '👕' },
  { name: 'Books', icon: '📚' },
  { name: 'Home & Kitchen', icon: '🏠' },
  { name: 'Sports', icon: '⚽' },
  { name: 'Beauty', icon: '💄' },
  { name: 'Toys', icon: '🧸' },
  { name: 'Other', icon: '📦' }
];

function renderCategories() {
  const grids = ['homeCategoriesGrid', 'shopCategoriesGrid'];
  grids.forEach(gridId => {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    grid.innerHTML = categories.map(cat => `
      <div class="category-card ${selectedCategory === cat.name ? 'active' : ''}" 
           onclick="selectCategory('${cat.name}')">
        <div class="cat-icon">${cat.icon}</div>
        <div class="cat-name">${cat.name}</div>
      </div>
    `).join('');
  });
}

function selectCategory(category) {
  selectedCategory = category;
  productPage = 1;
  renderCategories();
  if (currentPage === 'home') navigateTo('shop');
  else loadProducts();
}

function getStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

function formatPrice(price) {
  return '₹' + price.toLocaleString('en-IN');
}

function getDiscount(price, original) {
  if (!original || original <= price) return 0;
  return Math.round(((original - price) / original) * 100);
}

function renderProductCard(product) {
  const discount = getDiscount(product.price, product.originalPrice);
  return `
    <div class="product-card">
      <div class="product-image" onclick="showProductDetail('${product._id}')">
        <img src="${product.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'}" 
             alt="${product.name}"
             onerror="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'">
        <div class="product-badges">
          ${product.featured ? '<span class="badge badge-featured">Featured</span>' : ''}
          ${discount > 0 ? `<span class="badge badge-sale">${discount}% OFF</span>` : ''}
        </div>
        <div class="product-wishlist">♡</div>
      </div>
      <div class="product-info">
        <div class="product-category">${product.category}</div>
        <div class="product-name">${product.name}</div>
        <div class="product-rating">
          <span class="stars">${getStars(product.rating)}</span>
          <span class="review-count">(${product.numReviews})</span>
        </div>
        <div class="product-price">
          <span class="current-price">${formatPrice(product.price)}</span>
          ${product.originalPrice > product.price ? `<span class="original-price">${formatPrice(product.originalPrice)}</span>` : ''}
          ${discount > 0 ? `<span class="discount-tag">${discount}% off</span>` : ''}
        </div>
        <div class="product-actions">
          <button class="btn btn-primary btn-sm" onclick="addToCart('${product._id}', '${product.name.replace(/'/g, "\\'")}', ${product.price}, '${product.image}')">
            🛒 Add to Cart
          </button>
          <button class="btn btn-secondary btn-sm" onclick="showProductDetail('${product._id}')">
            View
          </button>
        </div>
      </div>
    </div>
  `;
}

async function loadFeaturedProducts() {
  const grid = document.getElementById('featuredGrid');
  try {
    const data = await api('/api/products?featured=true&limit=6');
    if (data.products.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">📦</div><h3>No featured products yet</h3><p>Check back soon!</p></div>';
    } else {
      grid.innerHTML = data.products.map(renderProductCard).join('');
    }
  } catch (error) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Couldn't load products</h3><p>${error.message}</p></div>`;
  }
}

async function loadProducts() {
  const grid = document.getElementById('productsGrid');
  const search = document.getElementById('searchInput').value;
  const sort = document.getElementById('sortSelect').value;

  grid.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';

  try {
    let url = `/api/products?page=${productPage}&limit=12&sort=${sort}`;
    if (selectedCategory !== 'All') url += `&category=${encodeURIComponent(selectedCategory)}`;
    if (search) url += `&search=${encodeURIComponent(search)}`;

    const data = await api(url);

    document.getElementById('productsCount').textContent = `${data.total} product${data.total !== 1 ? 's' : ''} found`;

    if (data.products.length === 0) {
      grid.innerHTML = '<div class="empty-state"><div class="empty-icon">🔍</div><h3>No products found</h3><p>Try a different search or category</p></div>';
    } else {
      grid.innerHTML = data.products.map(renderProductCard).join('');
    }

    renderPagination(data.page, data.pages);
  } catch (error) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Error loading products</h3><p>${error.message}</p></div>`;
  }
}

function debounceSearch() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    productPage = 1;
    loadProducts();
  }, 400);
}

function renderPagination(current, total) {
  const pagination = document.getElementById('pagination');
  if (total <= 1) { pagination.innerHTML = ''; return; }

  let html = `<button class="page-btn" onclick="goToPage(${current - 1})" ${current === 1 ? 'disabled' : ''}>‹</button>`;

  for (let i = 1; i <= total; i++) {
    html += `<button class="page-btn ${i === current ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
  }

  html += `<button class="page-btn" onclick="goToPage(${current + 1})" ${current === total ? 'disabled' : ''}>›</button>`;
  pagination.innerHTML = html;
}

function goToPage(page) {
  productPage = page;
  loadProducts();
  window.scrollTo(0, 200);
}

async function showProductDetail(id) {
  document.getElementById('productDetailModal').classList.add('show');
  const content = document.getElementById('productDetailContent');
  content.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';

  try {
    const data = await api(`/api/products/${id}`);
    const p = data.product;
    const discount = getDiscount(p.price, p.originalPrice);
    const stockClass = p.stock > 10 ? 'in-stock' : p.stock > 0 ? 'low-stock' : 'out-of-stock';
    const stockText = p.stock > 10 ? 'In Stock' : p.stock > 0 ? `Only ${p.stock} left` : 'Out of Stock';

    content.innerHTML = `
      <div class="product-detail">
        <div class="product-detail-image">
          <img src="${p.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'}" 
               alt="${p.name}"
               onerror="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'">
        </div>
        <div class="product-detail-info">
          <div class="product-category">${p.category}</div>
          <h2>${p.name}</h2>
          <div class="product-rating" style="margin:0.5rem 0;">
            <span class="stars">${getStars(p.rating)}</span>
            <span class="review-count">${p.rating} (${p.numReviews} reviews)</span>
          </div>
          <div class="product-price" style="margin:1rem 0;">
            <span class="current-price" style="font-size:1.75rem;">${formatPrice(p.price)}</span>
            ${p.originalPrice > p.price ? `<span class="original-price">${formatPrice(p.originalPrice)}</span>` : ''}
            ${discount > 0 ? `<span class="discount-tag">${discount}% off</span>` : ''}
          </div>
          <p class="product-description">${p.description}</p>
          <div class="product-meta">
            <div class="product-meta-item">
              <span class="meta-icon">🏷️</span>
              <span>Brand: <strong>${p.brand}</strong></span>
            </div>
            <div class="product-meta-item">
              <span class="meta-icon">📦</span>
              <span class="stock-status ${stockClass}">${stockText}</span>
            </div>
            <div class="product-meta-item">
              <span class="meta-icon">🚚</span>
              <span>Free shipping on orders above ₹500</span>
            </div>
          </div>
          <button class="btn btn-primary btn-lg btn-block" 
                  onclick="addToCart('${p._id}', '${p.name.replace(/'/g, "\\'")}', ${p.price}, '${p.image}'); closeModal('productDetailModal');"
                  ${p.stock === 0 ? 'disabled' : ''}>
            ${p.stock === 0 ? '❌ Out of Stock' : '🛒 Add to Cart'}
          </button>
        </div>
      </div>
    `;
  } catch (error) {
    content.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Error</h3><p>${error.message}</p></div>`;
  }
}

// ==========================================
// Shopping Cart
// ==========================================
function toggleCart() {
  const overlay = document.getElementById('cartOverlay');
  const sidebar = document.getElementById('cartSidebar');
  overlay.classList.toggle('show');
  sidebar.classList.toggle('show');
}

function addToCart(id, name, price, image) {
  const existing = cart.find(item => item.id === id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ id, name, price, image, quantity: 1 });
  }
  saveCart();
  renderCart();
  showToast(`${name} added to cart!`, 'success');
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  saveCart();
  renderCart();
}

function updateQuantity(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) {
    removeFromCart(id);
    return;
  }
  saveCart();
  renderCart();
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartBadge();
}

function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  const total = cart.reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = total;
  badge.style.display = total > 0 ? 'flex' : 'none';
}

function getCartTotals() {
  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const tax = Math.round(subtotal * 0.18 * 100) / 100;
  const shipping = subtotal > 500 ? 0 : 50;
  const total = Math.round((subtotal + tax + shipping) * 100) / 100;
  return { subtotal, tax, shipping, total };
}

function renderCart() {
  const cartItemsEl = document.getElementById('cartItems');
  const cartFooter = document.getElementById('cartFooter');
  const cartCount = document.getElementById('cartCount');

  updateCartBadge();
  cartCount.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `
      <div class="cart-empty">
        <div class="empty-cart-icon">🛒</div>
        <h3>Your cart is empty</h3>
        <p>Add some products to get started!</p>
      </div>
    `;
    cartFooter.style.display = 'none';
    return;
  }

  cartItemsEl.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-image">
        <img src="${item.image || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'}" 
             alt="${item.name}"
             onerror="this.src='https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500'">
      </div>
      <div class="cart-item-details">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatPrice(item.price)}</div>
        <div class="quantity-control">
          <button class="quantity-btn" onclick="updateQuantity('${item.id}', -1)">−</button>
          <span class="quantity-value">${item.quantity}</span>
          <button class="quantity-btn" onclick="updateQuantity('${item.id}', 1)">+</button>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart('${item.id}')" title="Remove">🗑️</button>
    </div>
  `).join('');

  const totals = getCartTotals();
  document.getElementById('cartSubtotal').textContent = formatPrice(totals.subtotal);
  document.getElementById('cartTax').textContent = formatPrice(totals.tax);
  document.getElementById('cartShipping').textContent = totals.shipping === 0 ? 'FREE' : formatPrice(totals.shipping);
  document.getElementById('cartTotal').textContent = formatPrice(totals.total);
  cartFooter.style.display = 'block';
}

// ==========================================
// Checkout
// ==========================================
let checkoutStep = 1;

function startCheckout() {
  if (!currentUser) {
    showToast('Please login to checkout', 'warning');
    toggleCart();
    showAuthModal('login');
    return;
  }
  if (cart.length === 0) return;

  toggleCart();
  checkoutStep = 1;
  renderCheckout();
  document.getElementById('checkoutModal').classList.add('show');
}

function renderCheckout() {
  const content = document.getElementById('checkoutContent');
  const totals = getCartTotals();

  // Steps indicator
  const stepsHTML = `
    <div class="checkout-steps">
      <div class="checkout-step ${checkoutStep >= 1 ? 'active' : ''} ${checkoutStep > 1 ? 'completed' : ''}">
        <span class="step-number">${checkoutStep > 1 ? '✓' : '1'}</span>
        <span>Shipping</span>
      </div>
      <div class="checkout-step-line ${checkoutStep > 1 ? 'completed' : ''}"></div>
      <div class="checkout-step ${checkoutStep >= 2 ? 'active' : ''} ${checkoutStep > 2 ? 'completed' : ''}">
        <span class="step-number">${checkoutStep > 2 ? '✓' : '2'}</span>
        <span>Payment</span>
      </div>
      <div class="checkout-step-line ${checkoutStep > 2 ? 'completed' : ''}"></div>
      <div class="checkout-step ${checkoutStep >= 3 ? 'active' : ''}">
        <span class="step-number">3</span>
        <span>Confirm</span>
      </div>
    </div>
  `;

  if (checkoutStep === 1) {
    content.innerHTML = stepsHTML + `
      <form id="shippingForm">
        <div class="form-group">
          <label class="form-label">Street Address</label>
          <input type="text" class="form-input" id="checkStreet" required placeholder="Enter street address"
                 value="${currentUser.address?.street || ''}">
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">City</label>
            <input type="text" class="form-input" id="checkCity" required placeholder="City"
                   value="${currentUser.address?.city || ''}">
          </div>
          <div class="form-group">
            <label class="form-label">State</label>
            <input type="text" class="form-input" id="checkState" required placeholder="State"
                   value="${currentUser.address?.state || ''}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">ZIP Code</label>
            <input type="text" class="form-input" id="checkZip" required placeholder="ZIP Code"
                   value="${currentUser.address?.zipCode || ''}">
          </div>
          <div class="form-group">
            <label class="form-label">Country</label>
            <input type="text" class="form-input" id="checkCountry" value="${currentUser.address?.country || 'India'}" required>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-block btn-lg" onclick="goToCheckoutStep(2)">Continue to Payment →</button>
      </form>
    `;
  } else if (checkoutStep === 2) {
    content.innerHTML = stepsHTML + `
      <h3 style="margin-bottom:1rem;font-weight:600;">Select Payment Method</h3>
      <div class="payment-options">
        <div class="payment-option selected" onclick="selectPayment(this, 'COD')">
          <div class="payment-icon">💰</div>
          <div class="payment-name">Cash on Delivery</div>
        </div>
        <div class="payment-option" onclick="selectPayment(this, 'Card')">
          <div class="payment-icon">💳</div>
          <div class="payment-name">Credit/Debit Card</div>
        </div>
        <div class="payment-option" onclick="selectPayment(this, 'UPI')">
          <div class="payment-icon">📱</div>
          <div class="payment-name">UPI</div>
        </div>
      </div>
      <div class="flex gap-1">
        <button class="btn btn-secondary btn-lg" onclick="goToCheckoutStep(1)">← Back</button>
        <button class="btn btn-primary btn-lg" style="flex:1;" onclick="goToCheckoutStep(3)">Review Order →</button>
      </div>
    `;
  } else if (checkoutStep === 3) {
    content.innerHTML = stepsHTML + `
      <div class="order-summary-card">
        <h4>Order Items</h4>
        ${cart.map(item => `
          <div class="order-item-mini">
            <span class="item-name">${item.name} × ${item.quantity}</span>
            <span class="item-total">${formatPrice(item.price * item.quantity)}</span>
          </div>
        `).join('')}
      </div>
      <div class="order-summary-card">
        <h4>Order Summary</h4>
        <div class="order-item-mini">
          <span class="item-name">Subtotal</span>
          <span class="item-total">${formatPrice(totals.subtotal)}</span>
        </div>
        <div class="order-item-mini">
          <span class="item-name">GST (18%)</span>
          <span class="item-total">${formatPrice(totals.tax)}</span>
        </div>
        <div class="order-item-mini">
          <span class="item-name">Shipping</span>
          <span class="item-total">${totals.shipping === 0 ? 'FREE' : formatPrice(totals.shipping)}</span>
        </div>
        <div class="order-item-mini" style="font-weight:700;font-size:1.1rem;padding-top:0.5rem;border-top:1px solid var(--border);margin-top:0.5rem;">
          <span>Total</span>
          <span>${formatPrice(totals.total)}</span>
        </div>
      </div>
      <div class="order-summary-card">
        <h4>Shipping Address</h4>
        <p style="color:var(--text-secondary);font-size:0.9rem;" id="checkoutAddressSummary"></p>
      </div>
      <div class="order-summary-card">
        <h4>Payment Method</h4>
        <p style="color:var(--text-secondary);font-size:0.9rem;" id="checkoutPaymentSummary"></p>
      </div>
      <div class="flex gap-1">
        <button class="btn btn-secondary btn-lg" onclick="goToCheckoutStep(2)">← Back</button>
        <button class="btn btn-success btn-lg" style="flex:1;" onclick="placeOrder()" id="placeOrderBtn">🔒 Place Order</button>
      </div>
    `;

    // Fill summaries
    document.getElementById('checkoutAddressSummary').textContent =
      `${checkoutData.street}, ${checkoutData.city}, ${checkoutData.state} - ${checkoutData.zipCode}, ${checkoutData.country}`;
    document.getElementById('checkoutPaymentSummary').textContent =
      checkoutData.paymentMethod === 'COD' ? '💰 Cash on Delivery' :
        checkoutData.paymentMethod === 'Card' ? '💳 Credit/Debit Card' : '📱 UPI';
  }
}

let checkoutData = { street: '', city: '', state: '', zipCode: '', country: 'India', paymentMethod: 'COD' };

function goToCheckoutStep(step) {
  if (step === 2) {
    // Validate shipping
    const street = document.getElementById('checkStreet')?.value;
    const city = document.getElementById('checkCity')?.value;
    const state = document.getElementById('checkState')?.value;
    const zip = document.getElementById('checkZip')?.value;
    const country = document.getElementById('checkCountry')?.value;
    if (!street || !city || !state || !zip) {
      showToast('Please fill all shipping fields', 'warning');
      return;
    }
    checkoutData = { ...checkoutData, street, city, state, zipCode: zip, country };
  }
  checkoutStep = step;
  renderCheckout();
}

function selectPayment(el, method) {
  document.querySelectorAll('.payment-option').forEach(o => o.classList.remove('selected'));
  el.classList.add('selected');
  checkoutData.paymentMethod = method;
}

async function placeOrder() {
  const btn = document.getElementById('placeOrderBtn');
  btn.disabled = true;
  btn.textContent = '⏳ Placing Order...';

  try {
    const orderData = {
      orderItems: cart.map(item => ({ product: item.id, quantity: item.quantity })),
      shippingAddress: {
        street: checkoutData.street,
        city: checkoutData.city,
        state: checkoutData.state,
        zipCode: checkoutData.zipCode,
        country: checkoutData.country
      },
      paymentMethod: checkoutData.paymentMethod
    };

    const data = await api('/api/orders', {
      method: 'POST',
      body: JSON.stringify(orderData)
    });

    // Success!
    cart = [];
    saveCart();
    renderCart();

    const content = document.getElementById('checkoutContent');
    content.innerHTML = `
      <div class="order-success">
        <div class="success-icon">✅</div>
        <h2>Order Placed Successfully!</h2>
        <p>Your order ID: <strong>${data.order._id}</strong></p>
        <p>Total: <strong>${formatPrice(data.order.totalPrice)}</strong></p>
        <p style="margin-top:1rem;">We'll start processing your order right away. 🚀</p>
        <button class="btn btn-primary btn-lg mt-2" onclick="closeModal('checkoutModal'); navigateTo('orders');">
          View My Orders →
        </button>
      </div>
    `;
  } catch (error) {
    showToast(error.message, 'error');
    btn.disabled = false;
    btn.textContent = '🔒 Place Order';
  }
}

// ==========================================
// My Orders
// ==========================================
async function loadMyOrders() {
  const list = document.getElementById('ordersList');
  list.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';

  try {
    const data = await api('/api/orders/my');

    if (data.orders.length === 0) {
      list.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📦</div>
          <h3>No orders yet</h3>
          <p>Start shopping to see your orders here!</p>
          <button class="btn btn-primary mt-2" onclick="navigateTo('shop')">🛍️ Shop Now</button>
        </div>
      `;
      return;
    }

    list.innerHTML = data.orders.map(order => `
      <div class="order-card">
        <div class="order-card-header">
          <span class="order-id">Order #${order._id.slice(-8).toUpperCase()}</span>
          <span class="status-badge ${order.status.toLowerCase()}">${order.status}</span>
        </div>
        <div class="order-card-items">
          ${order.orderItems.map(item => `
            <div class="order-card-item">
              <span>${item.name} × ${item.quantity}</span>
              <span>${formatPrice(item.price * item.quantity)}</span>
            </div>
          `).join('')}
        </div>
        <div class="order-card-footer">
          <div>
            <div class="order-total">${formatPrice(order.totalPrice)}</div>
            <div class="order-date">${new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
          </div>
          <div class="flex gap-1">
            <span class="status-badge ${order.paymentStatus.toLowerCase()}">${order.paymentStatus}</span>
          </div>
        </div>
      </div>
    `).join('');
  } catch (error) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><h3>Error</h3><p>${error.message}</p></div>`;
  }
}

// ==========================================
// Admin Dashboard
// ==========================================
function switchAdminTab(tab) {
  document.querySelectorAll('.admin-tab').forEach(t => t.style.display = 'none');
  document.querySelectorAll('.admin-sidebar-link').forEach(l => l.classList.remove('active'));

  const tabMap = {
    'dashboard': 'dashboardTab',
    'admin-products': 'adminProductsTab',
    'admin-orders': 'adminOrdersTab',
    'admin-users': 'adminUsersTab'
  };

  document.getElementById(tabMap[tab]).style.display = 'block';
  document.querySelector(`.admin-sidebar-link[data-tab="${tab}"]`).classList.add('active');

  // Load data
  switch (tab) {
    case 'dashboard': loadAdminStats(); break;
    case 'admin-products': loadAdminProducts(); break;
    case 'admin-orders': loadAdminOrders(); break;
    case 'admin-users': loadAdminUsers(); break;
  }
}

async function loadAdminDashboard() {
  loadAdminStats();
}

async function loadAdminStats() {
  try {
    const data = await api('/api/users/stats');
    const s = data.stats;

    document.getElementById('statsGrid').innerHTML = `
      <div class="stat-card">
        <div class="stat-header">
          <div>
            <div class="stat-value">${formatPrice(s.totalRevenue)}</div>
            <div class="stat-label">Total Revenue</div>
          </div>
          <div class="stat-icon revenue">💰</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <div>
            <div class="stat-value">${s.totalOrders}</div>
            <div class="stat-label">Total Orders</div>
          </div>
          <div class="stat-icon orders">📦</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <div>
            <div class="stat-value">${s.totalProducts}</div>
            <div class="stat-label">Products</div>
          </div>
          <div class="stat-icon products">🛍️</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-header">
          <div>
            <div class="stat-value">${s.totalUsers}</div>
            <div class="stat-label">Users</div>
          </div>
          <div class="stat-icon users">👥</div>
        </div>
      </div>
    `;

    // Recent orders
    const tbody = document.getElementById('recentOrdersBody');
    if (s.recentOrders.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="text-center">No orders yet</td></tr>';
    } else {
      tbody.innerHTML = s.recentOrders.map(order => `
        <tr>
          <td>#${order._id.slice(-8).toUpperCase()}</td>
          <td>${order.user?.name || 'N/A'}</td>
          <td>${formatPrice(order.totalPrice)}</td>
          <td><span class="status-badge ${order.status.toLowerCase()}">${order.status}</span></td>
          <td>${new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
        </tr>
      `).join('');
    }
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function loadAdminProducts() {
  const tbody = document.getElementById('adminProductsBody');
  try {
    const data = await api('/api/products?limit=100');
    if (data.products.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center">No products</td></tr>';
      return;
    }
    tbody.innerHTML = data.products.map(p => `
      <tr>
        <td style="font-weight:600;">${p.name}</td>
        <td>${p.category}</td>
        <td>${formatPrice(p.price)}</td>
        <td><span class="status-badge ${p.stock > 0 ? 'delivered' : 'cancelled'}">${p.stock}</span></td>
        <td>${p.rating} ⭐</td>
        <td>
          <div class="flex gap-1">
            <button class="btn btn-secondary btn-sm" onclick="editProduct('${p._id}')">✏️</button>
            <button class="btn btn-danger btn-sm" onclick="deleteProduct('${p._id}', '${p.name.replace(/'/g, "\\'")}')">🗑️</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function loadAdminOrders() {
  const tbody = document.getElementById('adminOrdersBody');
  try {
    const data = await api('/api/orders?limit=50');
    if (data.orders.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center">No orders</td></tr>';
      return;
    }
    tbody.innerHTML = data.orders.map(order => `
      <tr>
        <td>#${order._id.slice(-8).toUpperCase()}</td>
        <td>${order.user?.name || 'N/A'}</td>
        <td>${order.orderItems.length} items</td>
        <td>${formatPrice(order.totalPrice)}</td>
        <td><span class="status-badge ${order.paymentStatus.toLowerCase()}">${order.paymentStatus}</span></td>
        <td><span class="status-badge ${order.status.toLowerCase()}">${order.status}</span></td>
        <td>
          <select class="sort-select" style="min-width:120px;padding:0.4rem;font-size:0.8rem;" 
                  onchange="updateOrderStatus('${order._id}', this.value)">
            <option value="Processing" ${order.status === 'Processing' ? 'selected' : ''}>Processing</option>
            <option value="Confirmed" ${order.status === 'Confirmed' ? 'selected' : ''}>Confirmed</option>
            <option value="Shipped" ${order.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
            <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function updateOrderStatus(orderId, status) {
  try {
    await api(`/api/orders/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
    showToast(`Order updated to ${status}`, 'success');
    loadAdminOrders();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function loadAdminUsers() {
  const tbody = document.getElementById('adminUsersBody');
  try {
    const data = await api('/api/users');
    tbody.innerHTML = data.users.map(user => `
      <tr>
        <td style="font-weight:600;">${user.name}</td>
        <td>${user.email}</td>
        <td><span class="status-badge ${user.role === 'admin' ? 'shipped' : 'confirmed'}">${user.role}</span></td>
        <td>${new Date(user.createdAt).toLocaleDateString('en-IN')}</td>
        <td>
          ${user.role !== 'admin' ? `<button class="btn btn-danger btn-sm" onclick="deleteUser('${user._id}', '${user.name}')">🗑️</button>` : '—'}
        </td>
      </tr>
    `).join('');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function deleteUser(id, name) {
  if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
  try {
    await api(`/api/users/${id}`, { method: 'DELETE' });
    showToast('User deleted', 'success');
    loadAdminUsers();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// Admin Product CRUD
function showAddProductModal() {
  document.getElementById('productFormId').value = '';
  document.getElementById('productFormTitle').textContent = 'Add Product';
  document.getElementById('productFormSubmitBtn').textContent = 'Add Product';
  document.getElementById('productForm').reset();
  document.getElementById('productFormModal').classList.add('show');
}

async function editProduct(id) {
  try {
    const data = await api(`/api/products/${id}`);
    const p = data.product;
    document.getElementById('productFormId').value = p._id;
    document.getElementById('productFormTitle').textContent = 'Edit Product';
    document.getElementById('productFormSubmitBtn').textContent = 'Save Changes';
    document.getElementById('productFormName').value = p.name;
    document.getElementById('productFormDesc').value = p.description;
    document.getElementById('productFormPrice').value = p.price;
    document.getElementById('productFormOrigPrice').value = p.originalPrice || '';
    document.getElementById('productFormCategory').value = p.category;
    document.getElementById('productFormStock').value = p.stock;
    document.getElementById('productFormBrand').value = p.brand;
    document.getElementById('productFormImage').value = p.image;
    document.getElementById('productFormFeatured').checked = p.featured;
    document.getElementById('productFormModal').classList.add('show');
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function handleProductSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('productFormId').value;
  const productData = {
    name: document.getElementById('productFormName').value,
    description: document.getElementById('productFormDesc').value,
    price: parseFloat(document.getElementById('productFormPrice').value),
    originalPrice: parseFloat(document.getElementById('productFormOrigPrice').value) || 0,
    category: document.getElementById('productFormCategory').value,
    stock: parseInt(document.getElementById('productFormStock').value),
    brand: document.getElementById('productFormBrand').value,
    image: document.getElementById('productFormImage').value,
    featured: document.getElementById('productFormFeatured').checked
  };

  try {
    if (id) {
      await api(`/api/products/${id}`, { method: 'PUT', body: JSON.stringify(productData) });
      showToast('Product updated!', 'success');
    } else {
      await api('/api/products', { method: 'POST', body: JSON.stringify(productData) });
      showToast('Product added!', 'success');
    }
    closeModal('productFormModal');
    loadAdminProducts();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

async function deleteProduct(id, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  try {
    await api(`/api/products/${id}`, { method: 'DELETE' });
    showToast('Product deleted', 'success');
    loadAdminProducts();
  } catch (error) {
    showToast(error.message, 'error');
  }
}

// ==========================================
// Modals
// ==========================================
function closeModal(id) {
  document.getElementById(id).classList.remove('show');
}

// Close modals on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal(overlay.id);
  });
});

// ==========================================
// Navbar scroll effect
// ==========================================
window.addEventListener('scroll', () => {
  const navbar = document.getElementById('navbar');
  navbar.classList.toggle('scrolled', window.scrollY > 50);
});

// Mobile menu
function toggleMobileMenu() {
  document.getElementById('navLinks').classList.toggle('show');
}

// ==========================================
// Initialize
// ==========================================
async function init() {
  renderCategories();
  renderCart();
  await checkAuth();
  loadFeaturedProducts();
}

init();
