
const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Student name is required"]
  },
  grade: {
    type: Number,
    required: [true, "Grade is required"],
    min: [1, "Minimum grade is 1"],
    max: [12, "Maximum grade is 12"]
  },
  contact: {
    type: String,
    required: [true, "Contact number is required"],
    validate: {
      validator: function (v) {
        return /^[0-9]{10}$/.test(v);
      },
      message: props => `${props.value} is not a valid 10-digit number`
    }
  }
});

module.exports = mongoose.model("Listing", listingSchema);
