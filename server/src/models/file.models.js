import mongoose, { Schema } from "mongoose";

const fileSchema = new Schema({
  path: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  downloadedContent: {
    type: Number,
    required: true,
    default: 0,
  },
  // ✅ Optional Download Limit (null = unlimited)
  maxDownloads: {
    type: Number,
    default: null,
    min: 1,
  },

  // ✅ Optional Password Protection
  isPasswordProtected: {
    type: Boolean,
    default: false,
  },
  password: {
    type: String, // store hashed password using bcrypt
    default: null,
  },
  // ✅ Brute-force protection (temporary lockout after repeated failed tries)
  failedPasswordAttempts: {
    type: Number,
    default: 0,
  },
  passwordLockedUntil: {
    type: Date,
    default: null,
  },

  // ✅ Optional Expiry
  hasExpiry: {
    type: Boolean,
    default: false,
  },
  expiresAt: {
    type: Date,
    default: null,
  },

  // ✅ Status (active/inactive)
  status: {
    type: String,
    enum: ['active', 'inactive', 'expired'],
    default: 'active',
  },
  shortUrl: {
    type: String,
    default: null,
  },
  // ✅ User ID
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

}, { timestamps: true });

export const File = mongoose.model("File", fileSchema);
