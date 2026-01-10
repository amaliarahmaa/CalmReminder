const db = require("../config/firebase");

// ================= SHOW LOGIN =================
exports.showLogin = (req, res) => {
  res.render("login", { error: null });
};

// ================= LOGIN =================
exports.login = async (req, res) => {
  const { email } = req.body;

  try {
    const snapshot = await db
      .collection("users")
      .where("email", "==", email)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return res.render("login", { error: "User tidak ditemukan" });
    }

    const doc = snapshot.docs[0];
    const user = doc.data();

    if (user.role !== "admin") {
      return res.render("login", { error: "Akses hanya untuk admin" });
    }

    req.session.user = {
      uid: doc.id,
      email: user.email,
      role: user.role,
    };

    res.redirect("/");
  } catch (err) {
    console.error(err);
    res.render("login", { error: "Login gagal" });
  }
};

// ================= LOGOUT =================
exports.logout = (req, res) => {
  req.session.destroy(() => {
    res.redirect("/auth/login");
  });
};
