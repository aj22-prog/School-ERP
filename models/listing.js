const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Student name is required"],
      trim: true
    },
    rollNumber: {
      type: String,
      trim: true,
      default: function () {
        const randomNum = Math.floor(1000 + Math.random() * 9000);
        return `SCH-${new Date().getFullYear()}-${randomNum}`;
      }
    },
    grade: {
      type: Number,
      required: [true, "Grade is required"],
      min: [1, "Minimum grade is 1"],
      max: [12, "Maximum grade is 12"]
    },
    section: {
      type: String,
      default: "A",
      trim: true,
      uppercase: true
    },
    contact: {
      type: String,
      required: [true, "Contact number is required"],
      validate: {
        validator: function (v) {
          return /^[0-9]{10}$/.test(v);
        },
        message: props => `${props.value} is not a valid 10-digit phone number`
      }
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: ""
    },
    parentName: {
      type: String,
      trim: true,
      default: ""
    },
    gender: {
      type: String,
      enum: ["Male", "Female", "Other"],
      default: "Male"
    },
    dob: {
      type: Date,
      default: null
    },
    address: {
      type: String,
      trim: true,
      default: ""
    },
    status: {
      type: String,
      enum: ["Active", "Inactive", "Graduated"],
      default: "Active"
    },
    attendance: {
      type: Number,
      min: 0,
      max: 100,
      default: 92
    },
    feesStatus: {
      type: String,
      enum: ["Paid", "Pending", "Overdue"],
      default: "Paid"
    },
    image: {
      type: String,
      default: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=500&auto=format&fit=crop&q=80"
    }
  },
  {
    timestamps: true
  }
);

// Virtual for formatted enrollment date
listingSchema.virtual("formattedCreatedAt").get(function () {
  if (!this.createdAt) return "";
  return new Date(this.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
});

module.exports = mongoose.model("Listing", listingSchema);