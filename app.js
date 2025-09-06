const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Listing = require("./models/listing.js"); 
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine('ejs', ejsMate);
app.use(express.static(path.join(__dirname, "/public")));

// MongoDB connection
const mongo_url = "mongodb://127.0.0.1:27017/SCHOOL-ERP";

main()
  .then(() => {
    console.log("Connected to DB");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect(mongo_url);
}

// View engine setup
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));



// Routes

// Index route 
app.get("/listing", async (req, res) => {
  const allListings = await Listing.find({});
  res.render("listing/index", { listings: allListings });
});

// New route 
app.get("/listing/new", (req, res) => {
  res.render("listing/new.ejs");
});

// Show route 
app.get("/listing/:id", async (req, res) => {
  const { id } = req.params;
  const foundListing = await Listing.findById(id);
  res.render("listing/show.ejs", { listing: foundListing });
});

// Edit route
app.get("/listing/:id/edit", async (req, res) => {
  const { id } = req.params;
  const foundListing = await Listing.findById(id);
  res.render("listing/edit.ejs", { listing: foundListing });
});

// Create + error handling
app.post("/listing", async (req, res) => {
  try {
    const { listing } = req.body;
    const newListing = new Listing(listing);
    await newListing.save();
    res.redirect("/listing");
  } catch (err) {
    console.error("Validation Error:", err.message);

    let errorMessage = "Failed to create listing.";
    if (err.name === "ValidationError") {
      errorMessage = Object.values(err.errors).map(e => e.message).join(", ");
    }

    res.status(400).render("listing/new", {
      error: errorMessage,
      formData: req.body.listing 
    });
  }
});

// Delete route
app.delete("/listing/:id", async (req, res) => {
  const { id } = req.params;
  const deletedStudent = await Listing.findByIdAndDelete(id);
  console.log(deletedStudent);
  res.redirect("/listing");
});

// Root route
app.get("/", (req, res) => {
  res.send("Hi, I am root");
});

// Start server
app.listen(8080, () => {
  console.log("Server is listening on port 8080");
});
