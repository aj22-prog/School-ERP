const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");
const mongo_url = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/SCHOOL-ERP";

async function main() {
  await mongoose.connect(mongo_url);
  console.log("Connected to MongoDB for seeding...");

  // 1. Seed Students
  await Listing.deleteMany({});
  const createdStudents = await Listing.insertMany(initData.data);
  console.log(`Seeded ${createdStudents.length} student records.`);

  // 2. Seed Default Multi-Role Users
  await User.deleteMany({});

  const defaultUsers = [
    {
      name: "Dr. Alexander Wright",
      email: "admin@school.edu",
      password: "admin123",
      role: "admin",
      department: "Administration",
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400"
    },
    {
      name: "Prof. Eleanor Vance",
      email: "principal@school.edu",
      password: "principal123",
      role: "principal",
      department: "Academic Leadership",
      avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400"
    },
    {
      name: "Prof. Rajesh Sharma",
      email: "teacher@school.edu",
      password: "teacher123",
      role: "teacher",
      department: "Mathematics & Science",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400"
    },
    {
      name: "Aarav Sharma",
      email: "student@school.edu",
      password: "student123",
      role: "student",
      studentProfile: createdStudents[0]._id, // Linked to student Aarav Sharma
      avatar: createdStudents[0].image
    }
  ];

  // Save users sequentially to trigger pre-save bcrypt hashing hook
  for (const userData of defaultUsers) {
    const user = new User(userData);
    await user.save();
  }

  console.log("Default Multi-Role Users (Admin, Principal, Teacher, Student) successfully created.");
  console.log("Seeding completed.");
  await mongoose.connection.close();
}

main().catch((err) => {
  console.error("Seeding Error:", err);
  process.exit(1);
});