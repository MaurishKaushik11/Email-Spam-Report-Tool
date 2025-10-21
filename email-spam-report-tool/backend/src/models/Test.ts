const mongoose = require('mongoose');

// Connect to MongoDB (with error handling for demo)
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/email-spam-report')
.then(() => console.log('✅ MongoDB connected successfully'))
.catch(err => {
  console.log('⚠️ MongoDB connection failed:', err.message);
  console.log('🔧 Server will run in demo mode without database');
});

const testSchema = new mongoose.Schema({
  testCode: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  userEmail: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: '24h' // Auto-delete after 24 hours
  },
  completedAt: {
    type: Date
  },
  results: [{
    provider: {
      type: String,
      required: true
    },
    emailAddress: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['found', 'not_found', 'error'],
      default: 'pending'
    },
    folder: {
      type: String,
      enum: ['Inbox', 'Spam', 'Promotions', 'Social', 'Updates', 'Other']
    },
    messageId: String,
    error: String,
    checkedAt: Date
  }],
  reportUrl: String,
  deliverabilityScore: {
    type: Number,
    min: 0,
    max: 100
  }
});

// Index for faster queries
testSchema.index({ createdAt: -1 });
testSchema.index({ userEmail: 1, createdAt: -1 });

const Test = mongoose.model('Test', testSchema);

module.exports = { Test, mongoose };
