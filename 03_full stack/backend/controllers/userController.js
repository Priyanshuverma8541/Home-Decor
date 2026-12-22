// const User = require("../models/User");
// const bcrypt = require("bcryptjs");
// const jwt = require("jsonwebtoken");

// // ===============================
// // 🔐 Generate JWT
// // ===============================
// const generateToken = (id) => {
//   return jwt.sign({ id }, process.env.JWT_SECRET, {
//     expiresIn: "30d",
//   });
// };

// // ===============================
// // 🏠 Home
// // ===============================
// const home = async (req, res) => {
//   res.status(200).json({
//     message: "Welcome to Savitri Jewellers API",
//   });
// };

// // ===============================
// // 🔹 REGISTER
// // ===============================
// const register = async (req, res) => {
//   try {
//     const { fullName, userId, email, password } = req.body;

//     // Check existing user
//     const existingUser = await User.findOne({
//       $or: [{ email }, { userId }],
//     });

//     if (existingUser) {
//       return res.status(400).json({
//         message: "Email or UserID already exists",
//       });
//     }

//     // Strong password validation
//     const passwordRegex =
//       /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).{8,}$/;

//     if (!passwordRegex.test(password)) {
//       return res.status(400).json({
//         message: "Password not strong enough",
//       });
//     }

//     // Hash password
//     const hashedPassword = await bcrypt.hash(password, 10);

//     const user = await User.create({
//       fullName,
//       userId,
//       email,
//       password: hashedPassword,
//     });

//     res.status(201).json({
//       message: "Registration successful",
//       token: generateToken(user._id),
//       user: {
//         id: user._id,
//         fullName: user.fullName,
//         userId: user.userId,
//         email: user.email,
//         role: user.role,
//       },
//     });

//   } catch (error) {
//     console.error(error);
//     res.status(500).json({
//       message: "Registration failed",
//     });
//   }
// };

// // ===============================
// // 🔑 LOGIN (Email OR UserID)
// // ===============================
// const login = async (req, res) => {
//   try {
//     const { identifier, password } = req.body;

//     const user = await User.findOne({
//       $or: [{ email: identifier }, { userId: identifier }],
//     });

//     if (!user) {
//       return res.status(401).json({
//         message: "Invalid credentials",
//       });
//     }

//     const isMatch = await bcrypt.compare(password, user.password);

//     if (!isMatch) {
//       return res.status(401).json({
//         message: "Invalid credentials",
//       });
//     }

//     res.status(200).json({
//       message: "Login successful",
//       token: generateToken(user._id),
//       user: {
//         id: user._id,
//         fullName: user.fullName,
//         userId: user.userId,
//         email: user.email,
//         role: user.role,
//       },
//     });

//   } catch (error) {
//     console.error(error);
//     res.status(500).json({
//       message: "Login failed",
//     });
//   }
// };

// // ===============================
// // 👤 PROFILE
// // ===============================
// const getProfile = async (req, res) => {
//   res.json(req.user);
// };

// // ===============================
// // 🔍 GET ALL USERS (ADMIN)
// // ===============================
// const getAllUsers = async (req, res) => {
//   if (req.user.role !== "admin") {
//     return res.status(403).json({
//       message: "Admin access only",
//     });
//   }

//   const users = await User.find().select("-password");
//   res.json(users);
// };

// // ===============================
// // ❌ DELETE USER (ADMIN)
// // ===============================
// const deleteUser = async (req, res) => {
//   if (req.user.role !== "admin") {
//     return res.status(403).json({
//       message: "Admin access only",
//     });
//   }

//   await User.findByIdAndDelete(req.params.id);
//   res.json({ message: "User deleted successfully" });
// };

// module.exports = {
//   home,
//   register,
//   login,
//   getProfile,
//   getAllUsers,
//   deleteUser,
// }; 

const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "30d",
  });
};

// ================= REGISTER =================
const register = async (req, res) => {
  try {
    const { fullName, userId, email, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { userId: userId.toLowerCase() }],
    });

    if (existingUser) {
      return res.status(400).json({
        message: "Email or UserID already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName,
      userId: userId.toLowerCase(),
      email: email.toLowerCase(),
      password: hashedPassword,
    });

    res.status(201).json({
      message: "Registration successful",
      token: generateToken(user._id),
      user: {
        id: user._id,
        fullName: user.fullName,
        userId: user.userId,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ message: "Registration failed" });
  }
};

// ================= LOGIN =================
const login = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { userId: identifier.toLowerCase() },
      ],
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    res.status(200).json({
      message: "Login successful",
      token: generateToken(user._id),
      user: {
        id: user._id,
        fullName: user.fullName,
        userId: user.userId,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ message: "Login failed" });
  }
};

// ================= PROFILE =================
const getProfile = async (req, res) => {
  res.json(req.user);
};

module.exports = { register, login, getProfile };