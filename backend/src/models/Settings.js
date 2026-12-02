const mongoose = require('mongoose');

// Singleton document — there is only ever one Settings record. We enforce
// this at the service layer (findOneAndUpdate with upsert) rather than a
// unique index on a constant field, since Mongoose doesn't need extra
// ceremony for a one-row config table.
const settingsSchema = new mongoose.Schema({
  instituteName: {
    type: String,
    required: true,
    default: 'BMS Institute of Technology and Management',
  },
  vision: {
    type: String,
    default:
      'To emerge as one of the finest technical institutions of higher learning, to develop engineering professionals who are technically competent, ethical and environment friendly for betterment of the society.',
  },
  mission: {
    type: String,
    default:
      'Accomplish stimulating learning environment through high quality academic instruction, innovation and industry-institute interface.',
  },
  address: {
    type: String,
    default: 'Doddaballapur Main Road, Avalahalli, Yelahanka, Bengaluru - 560119',
  },
  phone: {
    type: String,
    default: '080 - 2952 1171 / 6873 0444',
  },
  email: {
    type: String,
    default: 'principal@bmsit.in',
  },
  website: {
    type: String,
    default: 'https://bmsit.ac.in/',
  },
  socialLinks: {
    twitter: { type: String, default: 'https://twitter.com/bmsitm1' },
    facebook: { type: String, default: 'https://www.facebook.com/bmsit' },
    linkedin: {
      type: String,
      default: 'https://www.linkedin.com/school/bms-institute-of-technology-and-management/',
    },
    youtube: {
      type: String,
      default: 'https://www.youtube.com/channel/UCZLUwjJYZZvXvfPketkZZMQ',
    },
  },
  editorialBoard: [
    {
      name: { type: String, required: true },
      role: { type: String, required: true },
    },
  ],
  principalName: {
    type: String,
    default: 'Dr. Sanjay H A',
  },
  principalTitle: {
    type: String,
    default: 'Principal, BMSIT&M',
  },
  currentVolume: {
    type: Number,
    default: 12,
  },
  currentIssue: {
    type: Number,
    default: 2,
  },
  monthYear: {
    type: String,
    default: '',
  },
  coverAccent: {
    type: String,
    enum: ['royal-blue', 'navy-gold', 'emerald'],
    default: 'royal-blue',
  },
  coverMode: {
    type: String,
    enum: ['default', 'custom-hero', 'full-page'],
    default: 'default',
  },
  coverImageUrl: {
    type: String,
    default: '',
  },
  backCoverMode: {
    type: String,
    enum: ['default', 'custom-photo', 'full-page'],
    default: 'default',
  },
  backCoverImageUrl: {
    type: String,
    default: '',
  },
  showEditorialPage: {
    type: Boolean,
    default: true,
  },
  showBackCover: {
    type: Boolean,
    default: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
});

module.exports = mongoose.model('Settings', settingsSchema);