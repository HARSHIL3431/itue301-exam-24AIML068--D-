const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');
const AppError = require('../utils/AppError');

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('JWT configuration error on server.', 500);
  }
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function register(req, res, next) {
  try {
    const { name, email, password, phone, role } = req.body;

    if (role !== undefined && role !== 'customer') {
      return next(new AppError('Public registration cannot assign privileged roles', 403));
    }

    if (!name || !email || !password) {
      return next(new AppError('Name, email, and password are required', 400));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      return next(new AppError('Please provide a valid email address', 400));
    }

    if (String(password).length < 6) {
      return next(new AppError('Password must be at least 6 characters', 400));
    }

    const existingCustomer = await Customer.findOne({ email: normalizedEmail });
    if (existingCustomer) {
      return next(new AppError('An account with this email already exists', 409));
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const customer = await Customer.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone ? String(phone).trim() : undefined,
      role: 'customer',
    });

    const token = signToken(customer);

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        token,
        user: sanitizeUser(customer),
      },
    });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Email and password are required', 400));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await Customer.findOne({ email: normalizedEmail }).select('+password');

    if (!user) {
      return next(new AppError('Invalid credentials', 401));
    }

    const isMatch = await bcrypt.compare(String(password), user.password);
    if (!isMatch) {
      return next(new AppError('Invalid credentials', 401));
    }

    const token = signToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getMe(req, res, next) {
  try {
    res.status(200).json({
      success: true,
      message: 'Profile fetched successfully',
      data: {
        user: sanitizeUser(req.user),
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  getMe,
  sanitizeUser,
};
