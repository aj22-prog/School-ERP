require("dotenv").config();

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const flash = require("connect-flash");

const Listing = require("./models/listing.js");
const User = require("./models/user.js");
const upload = require("./middleware");

const {
  isLoggedIn,
  isGuest,
  requireRole,
  canDeleteStudent,
  canCreateStudent,
  setUserLocals
} = require("./middleware/auth.js");

const MONGO_URL = process.env.MONGO_URL || "mongodb://127.0.0.1:27017/SCHOOL-ERP";
const SESSION_SECRET = process.env.SESSION_SECRET || "school-erp-fallback-secret-2026";

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);
app.use(express.static(path.join(__dirname, "/public")));
app.use("/uploads", express.static(path.join(__dirname, "/uploads")));

app.use(
  session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: MONGO_URL,
      collectionName: "sessions",
      ttl: 60 * 60 * 24 * 7
    }),
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7
    }
  })
);

app.use(flash());
app.use(setUserLocals);

let isConnected = false;
async function connectDB() {
  if (isConnected || mongoose.connection.readyState >= 1) {
    isConnected = true;
    return;
  }
  try {
    await mongoose.connect(MONGO_URL);
    isConnected = true;
    console.log("Connected to MongoDB successfully");
  } catch (err) {
    console.error("MongoDB Connection Error:", err.message);
    throw err;
  }
}

connectDB();

app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

async function getDashboardStats() {
  const totalStudents = await Listing.countDocuments();
  const activeStudents = await Listing.countDocuments({ status: "Active" });
  const inactiveStudents = await Listing.countDocuments({ status: "Inactive" });
  const graduatedStudents = await Listing.countDocuments({ status: "Graduated" });

  const paidFeesCount = await Listing.countDocuments({ feesStatus: "Paid" });
  const pendingFeesCount = await Listing.countDocuments({ feesStatus: "Pending" });
  const overdueFeesCount = await Listing.countDocuments({ feesStatus: "Overdue" });

  const attendanceAgg = await Listing.aggregate([
    { $group: { _id: null, avgAttendance: { $avg: "$attendance" } } }
  ]);
  const avgAttendance = attendanceAgg.length > 0 ? Math.round(attendanceAgg[0].avgAttendance) : 0;

  const gradeAgg = await Listing.aggregate([
    { $group: { _id: "$grade", count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);

  const gradeMap = {};
  for (let g = 1; g <= 12; g++) gradeMap[g] = 0;
  gradeAgg.forEach(item => {
    if (item._id >= 1 && item._id <= 12) gradeMap[item._id] = item.count;
  });

  const maleCount = await Listing.countDocuments({ gender: "Male" });
  const femaleCount = await Listing.countDocuments({ gender: "Female" });
  const otherGenderCount = await Listing.countDocuments({ gender: "Other" });

  const recentStudents = await Listing.find({}).sort({ createdAt: -1 }).limit(6);

  return {
    totalStudents,
    activeStudents,
    inactiveStudents,
    graduatedStudents,
    avgAttendance,
    feesStats: {
      paid: paidFeesCount,
      pending: pendingFeesCount,
      overdue: overdueFeesCount,
      collectionRate: totalStudents > 0 ? Math.round((paidFeesCount / totalStudents) * 100) : 0
    },
    gradeDistribution: gradeMap,
    genderStats: { male: maleCount, female: femaleCount, other: otherGenderCount },
    recentStudents
  };
}

app.get("/login", isGuest, (req, res) => {
  res.render("auth/login", { pageTitle: "Sign In - School ERP", activePage: "login" });
});

app.post("/login", isGuest, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      req.flash("error", "Please provide both email and password.");
      return res.redirect("/login");
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      req.flash("error", "Invalid email or password.");
      return res.redirect("/login");
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      req.flash("error", "Invalid email or password.");
      return res.redirect("/login");
    }

    user.lastLogin = new Date();
    await user.save();

    req.session.user = user.toSafeObject();

    await new Promise((resolve, reject) => {
      req.session.save(err => (err ? reject(err) : resolve()));
    });

    req.flash("success", `Welcome back, ${user.name}!`);

    const returnUrl = req.session.returnTo;
    delete req.session.returnTo;

    if (user.role === "student") return res.redirect("/portal");
    res.redirect(returnUrl || "/dashboard");
  } catch (err) {
    console.error("Login error:", err);
    req.flash("error", "Login failed. Please try again.");
    res.redirect("/login");
  }
});

app.get("/register", isGuest, (req, res) => {
  res.render("auth/register", { pageTitle: "Create Account - School ERP", activePage: "register" });
});

app.post("/register", isGuest, async (req, res) => {
  try {
    const { name, email, password, role, department, gender } = req.body;
    const assignedRole = role === "teacher" ? "teacher" : "student";
    const selectedGender = gender === "Female" ? "Female" : (gender === "Other" ? "Other" : "Male");

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      req.flash("error", "An account with that email already exists.");
      return res.redirect("/register");
    }

    const genderParam = selectedGender === "Female" ? "&gender=female" : (selectedGender === "Male" ? "&gender=male" : "");
    const avatarUrl = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name.trim())}${genderParam}`;

    const newUser = new User({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: assignedRole,
      department: department || "",
      gender: selectedGender,
      avatar: avatarUrl
    });

    if (newUser.role === "student") {
      let studentMatch = await Listing.findOne({
        $or: [
          { email: email.toLowerCase().trim() },
          { name: new RegExp(name.trim(), "i") }
        ]
      });

      if (!studentMatch) {
        studentMatch = new Listing({
          name: newUser.name,
          email: newUser.email,
          gender: selectedGender,
          grade: 10,
          section: "A",
          contact: "9876543210",
          rollNumber: `SCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          status: "Active",
          attendance: 95,
          feesStatus: "Paid",
          parentName: "Guardian on Record",
          address: "Campus Residential, Block B",
          image: avatarUrl
        });
        await studentMatch.save();
      }

      newUser.studentProfile = studentMatch._id;
    }

    await newUser.save();
    req.session.user = newUser.toSafeObject();

    await new Promise((resolve, reject) => {
      req.session.save(err => (err ? reject(err) : resolve()));
    });

    req.flash("success", `Welcome, ${newUser.name}!`);

    if (newUser.role === "student") return res.redirect("/portal");
    res.redirect("/dashboard");
  } catch (err) {
    console.error("Registration error:", err);
    req.flash("error", "Failed to create account. Please check your details.");
    res.redirect("/register");
  }
});

app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/login");
  });
});

app.get("/profile", isLoggedIn, async (req, res) => {
  try {
    const user = await User.findById(req.session.user._id);
    res.render("auth/profile", {
      currentUser: user,
      pageTitle: "My Profile - School ERP",
      activePage: "profile"
    });
  } catch (err) {
    res.redirect("/dashboard");
  }
});

app.post("/profile", isLoggedIn, async (req, res) => {
  try {
    const { name, password, confirmPassword } = req.body;
    const user = await User.findById(req.session.user._id);

    if (name) user.name = name.trim();

    if (password && password.trim() !== "") {
      if (password !== confirmPassword) {
        req.flash("error", "Passwords do not match.");
        return res.redirect("/profile");
      }
      user.password = password;
    }

    await user.save();
    req.session.user = user.toSafeObject();
    req.flash("success", "Profile updated successfully.");
    res.redirect("/profile");
  } catch (err) {
    console.error("Profile update error:", err);
    req.flash("error", "Failed to update profile.");
    res.redirect("/profile");
  }
});

app.get("/portal", isLoggedIn, async (req, res) => {
  try {
    let student = null;

    if (req.session.user.studentProfile) {
      student = await Listing.findById(req.session.user.studentProfile);
    }

    if (!student) {
      student = await Listing.findOne({
        $or: [
          { email: req.session.user.email },
          { name: new RegExp(req.session.user.name, "i") }
        ]
      });
    }

    if (!student) {
      const userGender = req.session.user.gender || "Male";
      const genderParam = userGender === "Female" ? "&gender=female" : (userGender === "Male" ? "&gender=male" : "");
      const generatedAvatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(req.session.user.name)}${genderParam}`;

      student = new Listing({
        name: req.session.user.name,
        email: req.session.user.email,
        gender: userGender,
        grade: 10,
        section: "A",
        contact: "9876543210",
        rollNumber: `SCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
        status: "Active",
        attendance: 95,
        feesStatus: "Paid",
        parentName: "Guardian on Record",
        address: "Campus Residential, Block B",
        image: req.session.user.avatar || generatedAvatar
      });
      await student.save();

      await User.findByIdAndUpdate(req.session.user._id, { studentProfile: student._id });
      req.session.user.studentProfile = student._id;
    }

    res.render("portal/index", {
      student,
      pageTitle: `Student Portal - ${student.name}`,
      activePage: "portal"
    });
  } catch (err) {
    console.error("Portal error:", err);
    req.flash("error", "Unable to load student portal.");
    res.redirect("/login");
  }
});

app.get(["/", "/dashboard", "/listing/Dashboard", "/listing/dashboard"], isLoggedIn, async (req, res) => {
  if (req.session.user.role === "student") return res.redirect("/portal");

  try {
    const stats = await getDashboardStats();
    res.render("listing/dashboard", {
      stats,
      pageTitle: "Dashboard - School ERP",
      activePage: "dashboard"
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    res.status(500).render("listing/dashboard", {
      stats: {
        totalStudents: 0, activeStudents: 0, inactiveStudents: 0, avgAttendance: 0,
        feesStats: { paid: 0, pending: 0, overdue: 0, collectionRate: 0 },
        gradeDistribution: {}, genderStats: { male: 0, female: 0, other: 0 }, recentStudents: []
      },
      pageTitle: "Dashboard - School ERP",
      activePage: "dashboard"
    });
  }
});

app.get("/listing", isLoggedIn, requireRole("admin", "principal", "teacher"), async (req, res) => {
  try {
    const { search, grade, status, feesStatus, sort } = req.query;
    const filter = {};

    if (search && search.trim() !== "") {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [
        { name: regex }, { rollNumber: regex }, { contact: regex },
        { email: regex }, { parentName: regex }
      ];
    }

    if (grade && grade !== "all") filter.grade = parseInt(grade, 10);
    if (status && status !== "all") filter.status = status;
    if (feesStatus && feesStatus !== "all") filter.feesStatus = feesStatus;

    let sortOption = { createdAt: -1 };
    if (sort === "name-asc") sortOption = { name: 1 };
    else if (sort === "name-desc") sortOption = { name: -1 };
    else if (sort === "grade-asc") sortOption = { grade: 1, section: 1 };
    else if (sort === "grade-desc") sortOption = { grade: -1, section: 1 };
    else if (sort === "attendance-desc") sortOption = { attendance: -1 };

    const listings = await Listing.find(filter).sort(sortOption);
    const totalCount = await Listing.countDocuments();
    const activeCount = await Listing.countDocuments({ status: "Active" });

    res.render("listing/index", {
      listings, totalCount, activeCount,
      filteredCount: listings.length,
      search: search || "",
      selectedGrade: grade || "all",
      selectedStatus: status || "all",
      selectedFeesStatus: feesStatus || "all",
      selectedSort: sort || "newest",
      pageTitle: "All Students - School ERP",
      activePage: "students"
    });
  } catch (err) {
    console.error("Index route error:", err);
    res.status(500).redirect("/dashboard");
  }
});

app.get("/listing/new", isLoggedIn, canCreateStudent, (req, res) => {
  res.render("listing/new", {
    formData: {}, error: null,
    pageTitle: "Add New Student - School ERP",
    activePage: "new_student"
  });
});

app.get("/listing/:id", isLoggedIn, requireRole("admin", "principal", "teacher"), async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).redirect("/listing");

    const foundListing = await Listing.findById(id);
    if (!foundListing) {
      req.flash("error", "Student record not found.");
      return res.status(404).redirect("/listing");
    }

    res.render("listing/show", {
      listing: foundListing,
      pageTitle: `${foundListing.name} - Student Details`,
      activePage: "students"
    });
  } catch (err) {
    console.error("Show route error:", err);
    res.status(500).redirect("/listing");
  }
});

app.get("/listing/:id/edit", isLoggedIn, requireRole("admin", "principal", "teacher"), async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(404).redirect("/listing");

    const foundListing = await Listing.findById(id);
    if (!foundListing) {
      req.flash("error", "Student record not found.");
      return res.status(404).redirect("/listing");
    }

    res.render("listing/edit", {
      listing: foundListing, error: null,
      pageTitle: `Edit ${foundListing.name} - School ERP`,
      activePage: "students"
    });
  } catch (err) {
    console.error("Edit route error:", err);
    res.status(500).redirect("/listing");
  }
});

app.post("/listing", isLoggedIn, canCreateStudent, upload.single("listing[image]"), async (req, res) => {
  try {
    const listingData = req.body.listing || {};
    const newListing = new Listing(listingData);

    if (req.file) {
      newListing.image = `/uploads/${req.file.filename}`;
    } else if (listingData.imageUrl && listingData.imageUrl.trim() !== "") {
      newListing.image = listingData.imageUrl.trim();
    } else {
      const studentGender = newListing.gender || "Male";
      const genderParam = studentGender === "Female" ? "&gender=female" : (studentGender === "Male" ? "&gender=male" : "");
      newListing.image = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(newListing.name || "student")}${genderParam}`;
    }

    if (!newListing.rollNumber || newListing.rollNumber.trim() === "") {
      newListing.rollNumber = `SCH-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    await newListing.save();
    req.flash("success", `Student ${newListing.name} registered successfully.`);

    if (req.xhr || req.headers.accept?.includes("application/json")) {
      return res.json({ success: true, student: newListing });
    }
    res.redirect("/listing");
  } catch (err) {
    console.error("Create error:", err.message);
    let errorMessage = "Failed to create student profile.";
    if (err.name === "ValidationError") {
      errorMessage = Object.values(err.errors).map(e => e.message).join(", ");
    }
    if (req.xhr || req.headers.accept?.includes("application/json")) {
      return res.status(400).json({ success: false, error: errorMessage });
    }
    res.status(400).render("listing/new", {
      error: errorMessage, formData: req.body.listing || {},
      pageTitle: "Add New Student - School ERP", activePage: "new_student"
    });
  }
});

app.put("/listing/:id", isLoggedIn, requireRole("admin", "principal", "teacher"), upload.single("listing[image]"), async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body.listing || {};

    if (req.file) {
      updateData.image = `/uploads/${req.file.filename}`;
    } else if (updateData.imageUrl && updateData.imageUrl.trim() !== "") {
      updateData.image = updateData.imageUrl.trim();
    }

    const updatedStudent = await Listing.findByIdAndUpdate(
      id, { $set: updateData }, { new: true, runValidators: true }
    );

    if (!updatedStudent) {
      req.flash("error", "Student record not found.");
      return res.status(404).redirect("/listing");
    }

    req.flash("success", `${updatedStudent.name}'s record updated.`);
    if (req.xhr || req.headers.accept?.includes("application/json")) {
      return res.json({ success: true, student: updatedStudent });
    }
    res.redirect(`/listing/${id}`);
  } catch (err) {
    console.error("Update error:", err.message);
    let errorMessage = "Failed to update student profile.";
    if (err.name === "ValidationError") {
      errorMessage = Object.values(err.errors).map(e => e.message).join(", ");
    }
    if (req.xhr || req.headers.accept?.includes("application/json")) {
      return res.status(400).json({ success: false, error: errorMessage });
    }
    const existingListing = await Listing.findById(req.params.id);
    res.status(400).render("listing/edit", {
      listing: { ...existingListing?.toObject(), ...req.body.listing },
      error: errorMessage, pageTitle: "Edit Student - School ERP", activePage: "students"
    });
  }
});

app.delete("/listing/:id", isLoggedIn, canDeleteStudent, async (req, res) => {
  try {
    const { id } = req.params;
    const deletedStudent = await Listing.findByIdAndDelete(id);

    if (!deletedStudent) {
      if (req.xhr || req.headers.accept?.includes("application/json")) {
        return res.status(404).json({ success: false, error: "Student not found" });
      }
      return res.status(404).redirect("/listing");
    }

    req.flash("success", `${deletedStudent.name} deleted successfully.`);
    if (req.xhr || req.headers.accept?.includes("application/json")) {
      return res.json({ success: true, id });
    }
    res.redirect("/listing");
  } catch (err) {
    console.error("Delete error:", err);
    req.flash("error", "Failed to delete student.");
    res.redirect("/listing");
  }
});

app.get("/api/dashboard/stats", isLoggedIn, async (req, res) => {
  try {
    const stats = await getDashboardStats();
    res.json({ success: true, stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get("/api/students/export/csv", isLoggedIn, requireRole("admin", "principal", "teacher"), async (req, res) => {
  try {
    const students = await Listing.find({}).sort({ grade: 1, name: 1 });
    const headers = ["Roll Number", "Full Name", "Grade", "Section", "Gender", "Contact", "Email", "Parent Name", "Attendance (%)", "Fees Status", "Status"];
    const rows = students.map(s => [
      `"${s.rollNumber || ''}"`,
      `"${s.name.replace(/"/g, '""')}"`,
      s.grade,
      `"${s.section || 'A'}"`,
      `"${s.gender || 'Male'}"`,
      `"${s.contact}"`,
      `"${s.email || ''}"`,
      `"${(s.parentName || '').replace(/"/g, '""')}"`,
      s.attendance || 0,
      `"${s.feesStatus || 'Paid'}"`,
      `"${s.status || 'Active'}"`
    ]);
    const csvContent = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", `attachment; filename=Students_Export_${Date.now()}.csv`);
    res.send(csvContent);
  } catch (err) {
    console.error("CSV Export error:", err);
    res.status(500).send("Error exporting CSV");
  }
});

app.use((req, res) => {
  if (req.session?.user) {
    if (req.session.user.role === "student") return res.redirect("/portal");
    return res.redirect("/dashboard");
  }
  res.redirect("/login");
});

if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 8080;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`School ERP Server is listening on http://localhost:${PORT}`);
  });
}

module.exports = app;