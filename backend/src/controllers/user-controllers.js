import bcrypt from "bcrypt";
import { Session } from "../models/session-model.js";
import jwt from "jsonwebtoken";
import { User } from "../models/user-model.js";
import { verify } from "../config/verifing-mail.js";

export async function register(req, res) {
  try {
    let { username, email, password } = req.body;
    // console.log(username, email, password);

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All field are required!",
      });
    }
    const existingUser = await User.findOne({ $or: [{ email }, { username }] });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already existing !",
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    //! generating Token
    const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, {
      expiresIn: "10m",
    });
    //console.log(token);

    //! Verify Email
    verify(token, email);
    res.status(200).json({
      success: true,
      message: "User Created",
      data: newUser,
      token,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Something went wrong",
      error,
    });
  }
}
export async function verifyEmail(req, res) {
  try {
    const authHeaders = req.header.authorization;
      console.log(req.headers.authorization);

    if (!authHeaders) {
      return res.status(400).json({
        success: false,
        message: "Token is missing",
      });
    }
    const token = authHeaders.split(" ")[1];
    console.log(token);

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log(decoded);  // { id: '6a50948fd679fc30a09eda39', iat: 1783665807, exp: 1783666407 }
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        return res.status(400).json({
          success: false,
          message: "Token Expired",
        });
      }
      return res.status(400).json({
        success: false,
        message: "Token verification failed",
        error,
      });
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }
    user.isVerified = true;
    user.save();

    res.status(200).json({
      success: true,
      message: "Email verify successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Something went wrong",
      error,
    });
  }
}
export async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User does not exists",
      });
    }
    const isPassword = await bcrypt.compare(password, user.password);
    if (!isPassword) {
      return res.status(400).json({
        success: false,
        message: "Password Mismatched",
      });
    }
    if (!user.isVerified) {
      return res.status(400).json({
        success: false,
        message: "User not verified, Please verify yourself, check Email ",
      });
    }

    const existingSession = await Session.findOne({ userId: user._id });
    if (existingSession) {
      await Session.deleteOne({ userId: user._id });

      await Session.create({ userId: user._id });

      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
        expiresIn: "10d",
      });

      user.isLoggedIn = true;
      await user.save();

      res.status(200).json({
        success: true,
        message: "Login Success",
        data: { username: user.username },
        token,
      });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Something went wrong",
      error,
    });
  }
}
export async function logout(req, res) {
  try {
    const userId = req.userId;
    console.log("userID", userId);

    await Session.deleteMany({ userId });
    await User.findByIdAndUpdate(userId, { isLoggedIn: false });

    res.status(200).json({
      success: true,
      message: "user logged out successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Something went wrong",
      error,
    });
  }
}
