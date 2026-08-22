// School ERP - Multi-Role Authentication & Route Security Middleware

// Middleware to ensure user is logged in
const isLoggedIn = (req, res, next) => {
  if (!req.session || !req.session.user) {
    req.session.returnTo = req.originalUrl;
    req.flash("error", "You must be logged in to access that page.");
    return res.redirect("/login");
  }
  next();
};

// Middleware to redirect logged in users away from login/register
const isGuest = (req, res, next) => {
  if (req.session && req.session.user) {
    if (req.session.user.role === "student") {
      return res.redirect("/portal");
    }
    return res.redirect("/dashboard");
  }
  next();
};

// Middleware to restrict access to specific roles
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      req.flash("error", "Please login first.");
      return res.redirect("/login");
    }

    const userRole = req.session.user.role;
    if (!roles.includes(userRole)) {
      req.flash("error", `Access Denied: You do not have permission to view that resource. (${roles.join(" / ")} only)`);
      if (userRole === "student") {
        return res.redirect("/portal");
      }
      return res.redirect("/dashboard");
    }

    next();
  };
};

// Middleware for student deletion permission (Admin & Principal only)
const canDeleteStudent = (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ success: false, error: "Authentication required" });
  }

  const role = req.session.user.role;
  if (role !== "admin" && role !== "principal") {
    req.flash("error", "Permission Denied: Only Admin or Principal can delete student records.");
    return res.redirect("/listing");
  }
  next();
};

// Middleware for student creation permission (Admin & Principal only)
const canCreateStudent = (req, res, next) => {
  if (!req.session || !req.session.user) {
    req.flash("error", "Authentication required");
    return res.redirect("/login");
  }

  const role = req.session.user.role;
  if (role !== "admin" && role !== "principal") {
    req.flash("error", "Permission Denied: Only Admin or Principal can register new students.");
    return res.redirect("/listing");
  }
  next();
};

// Global locals middleware to inject user info and flash messages into all EJS templates
const setUserLocals = (req, res, next) => {
  const user = req.session?.user || null;
  res.locals.currentUser = user;
  res.locals.isAdmin = user?.role === "admin";
  res.locals.isPrincipal = user?.role === "principal";
  res.locals.isTeacher = user?.role === "teacher";
  res.locals.isStudent = user?.role === "student";
  res.locals.isStaff = ["admin", "principal", "teacher"].includes(user?.role);

  res.locals.successMsg = req.flash("success");
  res.locals.errorMsg = req.flash("error");
  res.locals.infoMsg = req.flash("info");

  next();
};

module.exports = {
  isLoggedIn,
  isGuest,
  requireRole,
  canDeleteStudent,
  canCreateStudent,
  setUserLocals
};
