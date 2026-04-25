/**
 * Listing.js — Mongoose Model
 *
 * Defines the structure for product listings on UniTrade.
 * Connects to the User model via the 'seller' field.
 */

const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a title'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Please provide a description'],
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Please enter a price'],
      min: [0, 'Price cannot be negative'],
    },
    condition: {
      type: String,
      required: [true, 'Condition is required'],
      enum: {
        values: ['New', 'Like New', 'Good', 'Fair', 'Poor'],
        message: 'Please select a valid condition',
      },
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ['Electronics', 'Books', 'Furniture', 'Clothing', 'Other'],
        message: 'Please select a valid category',
      },
    },
    images: {
      type: [String], // Array of local file paths or URLs
      validate: {
        validator: function (val) {
          return val.length <= 5; // Max 5 images per listing
        },
        message: 'You can upload a maximum of 5 images',
      },
    },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['Active', 'Sold', 'Expired'],
      default: 'Active',
    },
    location: {
      type: String,
      required: [true, 'Please specify a preferred meeting location on campus'],
      maxlength: [100, 'Location too long'],
    },
  },
  {
    timestamps: true, // Auto-generates createdAt and updatedAt
  }
);

// Indexes to speed up search and filtering
listingSchema.index({ title: 'text', description: 'text' });
listingSchema.index({ category: 1, status: 1 });
listingSchema.index({ seller: 1 });

module.exports = mongoose.model('Listing', listingSchema);
