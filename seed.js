const bcrypt = require('bcryptjs');
const { Users, Products, loadDB, saveDB } = require('./db');

async function seedData() {
  try {
    console.log('🌱 Seeding database...\n');

    // Clear existing data
    const db = { users: [], products: [], orders: [] };
    saveDB(db);

    // Create Admin User
    const adminPassword = await bcrypt.hash('admin123', 12);
    const admin = Users.create({
      name: 'Admin User',
      email: 'admin@store.com',
      password: adminPassword,
      role: 'admin',
      phone: '9876543210',
      address: {
        street: '123 Admin Street',
        city: 'Mumbai',
        state: 'Maharashtra',
        zipCode: '400001',
        country: 'India'
      }
    });

    // Create Regular User
    const userPassword = await bcrypt.hash('user123', 12);
    Users.create({
      name: 'John Doe',
      email: 'john@example.com',
      password: userPassword,
      role: 'user',
      phone: '9876543211',
      address: {
        street: '456 User Lane',
        city: 'Delhi',
        state: 'Delhi',
        zipCode: '110001',
        country: 'India'
      }
    });

    console.log('  ✅ Users seeded');

    // Create Products
    const products = [
      {
        name: 'iPhone 15 Pro Max',
        description: 'The most powerful iPhone ever with A17 Pro chip, titanium design, and a 48MP camera system. Features USB-C, Action button, and up to 29 hours of video playback.',
        price: 134900,
        originalPrice: 159900,
        category: 'Electronics',
        brand: 'Apple',
        image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=500',
        stock: 25,
        rating: 4.8,
        numReviews: 245,
        featured: true,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'Samsung Galaxy S24 Ultra',
        description: 'AI-powered smartphone with S Pen, 200MP camera, Snapdragon 8 Gen 3 processor, and a stunning 6.8" QHD+ Dynamic AMOLED display.',
        price: 129999,
        originalPrice: 144999,
        category: 'Electronics',
        brand: 'Samsung',
        image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500',
        stock: 30,
        rating: 4.7,
        numReviews: 189,
        featured: true,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'MacBook Air M3',
        description: 'Supercharged by the M3 chip. 15.3-inch Liquid Retina display, up to 18 hours battery life, and fanless design. The best laptop for everyday use.',
        price: 114900,
        originalPrice: 134900,
        category: 'Electronics',
        brand: 'Apple',
        image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500',
        stock: 15,
        rating: 4.9,
        numReviews: 312,
        featured: true,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'Sony WH-1000XM5 Headphones',
        description: 'Industry-leading noise cancellation with Auto NC Optimizer. Crystal clear hands-free calling with 4 beamforming microphones. 30-hour battery life.',
        price: 26990,
        originalPrice: 34990,
        category: 'Electronics',
        brand: 'Sony',
        image: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=500',
        stock: 50,
        rating: 4.6,
        numReviews: 578,
        featured: true,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'Nike Air Max 270',
        description: 'The Nike Air Max 270 delivers visible Air cushioning and a comfortable foam midsole. Modern lifestyle shoe with a sleek, sporty design.',
        price: 12995,
        originalPrice: 15995,
        category: 'Clothing',
        brand: 'Nike',
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500',
        stock: 100,
        rating: 4.5,
        numReviews: 423,
        featured: false,
        active: true,
        createdBy: admin._id
      },
      {
        name: "Levi's 501 Original Fit Jeans",
        description: 'The original jean. The icon. Since 1873. Straight leg through thigh with button fly. Sits at waist. Premium denim that gets better with time.',
        price: 3999,
        originalPrice: 5999,
        category: 'Clothing',
        brand: "Levi's",
        image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=500',
        stock: 200,
        rating: 4.4,
        numReviews: 891,
        featured: false,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'The Psychology of Money',
        description: 'Timeless lessons on wealth, greed, and happiness by Morgan Housel. This book uses short stories to convey that managing money is more about behavior than knowledge.',
        price: 299,
        originalPrice: 399,
        category: 'Books',
        brand: 'Harper Business',
        image: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=500',
        stock: 500,
        rating: 4.7,
        numReviews: 2341,
        featured: true,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'Instant Pot Duo 7-in-1',
        description: '7 appliances in 1: pressure cooker, slow cooker, rice cooker, steamer, sauté pan, yogurt maker, and warmer. 6-quart capacity for families.',
        price: 8999,
        originalPrice: 12999,
        category: 'Home & Kitchen',
        brand: 'Instant Pot',
        image: 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=500',
        stock: 45,
        rating: 4.6,
        numReviews: 1567,
        featured: false,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'Yoga Mat Premium 6mm',
        description: 'Extra thick 6mm TPE yoga mat with alignment lines. Non-slip surface, eco-friendly material. Perfect for yoga, pilates, and floor exercises.',
        price: 1499,
        originalPrice: 2499,
        category: 'Sports',
        brand: 'Boldfit',
        image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=500',
        stock: 150,
        rating: 4.3,
        numReviews: 234,
        featured: false,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'Maybelline Fit Me Foundation',
        description: 'Liquid foundation with a natural finish that fits skin tone and texture. Oil-free formula with SPF 22 for a poreless-looking complexion.',
        price: 499,
        originalPrice: 699,
        category: 'Beauty',
        brand: 'Maybelline',
        image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=500',
        stock: 300,
        rating: 4.2,
        numReviews: 1890,
        featured: false,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'LEGO Technic Lamborghini',
        description: 'Build the iconic Lamborghini Sián FKP 37 with this LEGO Technic set. 3,696 pieces with working features including sequential gearbox and moving pistons.',
        price: 34999,
        originalPrice: 44999,
        category: 'Toys',
        brand: 'LEGO',
        image: 'https://images.unsplash.com/photo-1587654780291-39c9404d7dd0?w=500',
        stock: 10,
        rating: 4.9,
        numReviews: 456,
        featured: true,
        active: true,
        createdBy: admin._id
      },
      {
        name: 'iPad Air M2',
        description: 'Supercharged by M2 chip with a stunning 11" Liquid Retina display. Supports Apple Pencil Pro and Magic Keyboard. Perfect for creativity on the go.',
        price: 59900,
        originalPrice: 69900,
        category: 'Electronics',
        brand: 'Apple',
        image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=500',
        stock: 35,
        rating: 4.7,
        numReviews: 678,
        featured: false,
        active: true,
        createdBy: admin._id
      }
    ];

    Products.insertMany(products);
    console.log('  ✅ Products seeded (12 products)\n');

    console.log('  ╔═══════════════════════════════════════╗');
    console.log('  ║         📧 Login Credentials          ║');
    console.log('  ╠═══════════════════════════════════════╣');
    console.log('  ║  Admin: admin@store.com / admin123    ║');
    console.log('  ║  User:  john@example.com / user123    ║');
    console.log('  ╚═══════════════════════════════════════╝');
    console.log('\n  ✅ Database seeded successfully!\n');

  } catch (error) {
    console.error('  ❌ Seed error:', error.message);
  }
}

seedData();
