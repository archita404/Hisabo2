const mongoose = require('mongoose');

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

let mongoMemoryServer = null;

const connectDB = async () => {
  const customUri = process.env.MONGO_URI;
  const mongoUri = customUri || 'mongodb://127.0.0.1:27017/hisaab-kitaab';

  // Atlas-এর জন্য সেফ টাইমআউট অপশন (১০ সেকেন্ড)
  const mongooseOptions = {
    serverSelectionTimeoutMS: 10000, // ১০ সেকেন্ড সময় পাবে ক্লাউডে কানেক্ট হতে
    socketTimeoutMS: 45000,
    autoIndex: true
  };

  try {
    const conn = await mongoose.connect(mongoUri, mongooseOptions);
    console.log(`✅ MongoDB connected successfully: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`❌ MongoDB initial connection failed: ${error.message}`);

    // যদি .env ফাইলে ক্লাউড MONGO_URI দেওয়া থাকে
    if (customUri) {
      console.warn('⚠️ Retrying MongoDB connection in 5 seconds... Check MongoDB Atlas IP whitelist (0.0.0.0/0).');
      await wait(5000);
      return connectDB();
    }

    // যদি লোকাল বা ক্লাউড URI না পাওয়া যায়, তখন In-Memory বা লোকাল রিট্রাই করবে
    console.log('Local MongoDB not detected. Launching in-memory MongoDB fallback...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoMemoryServer = await MongoMemoryServer.create();
      const inMemoryUri = mongoMemoryServer.getUri();
      const conn = await mongoose.connect(inMemoryUri, mongooseOptions);
      console.log(`✅ MongoDB In-Memory Server connected at ${inMemoryUri}`);
      return conn;
    } catch (memError) {
      console.warn('In-memory MongoDB unavailable. Retrying connection to:', mongoUri);
      let attempt = 0;
      while (mongoose.connection.readyState !== 1) {
        try {
          const conn = await mongoose.connect(mongoUri, mongooseOptions);
          console.log(`✅ MongoDB connected: ${conn.connection.host}`);
          return conn;
        } catch (retryError) {
          const retryDelay = Math.min(30000, 1000 * (2 ** Math.min(attempt, 5)));
          console.error(`MongoDB retry failed: ${retryError.message}. Retrying in ${Math.ceil(retryDelay / 1000)}s...`);
          attempt += 1;
          await wait(retryDelay);
        }
      }
      return mongoose.connection;
    }
  }
};

module.exports = connectDB;