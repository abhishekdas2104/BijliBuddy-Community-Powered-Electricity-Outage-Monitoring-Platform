const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function createToken(userId) {
  const secret = process.env.JWT_SECRET || 'bijlibuddy_dev_secret';
  return jwt.sign({ id: userId }, secret, { expiresIn: '7d' });
}

function formatUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    city: user.city,
    locality: user.locality,
    unitCode: user.unitCode || '',
    isActive: user.isActive,
    createdAt: user.createdAt
  };
}

async function registerUser(req, res, next) {
  try {
    const { name, email, phone, password, confirmPassword, city, locality } = req.body;

    if (!name || !email || !phone || !password || !confirmPassword || !city || !locality) {
      return res.status(400).json({ message: 'All registration fields are required.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: 'Password and confirm password do not match.' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Public registration always creates a resident account
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone: phone.trim(),
      passwordHash,
      role: 'resident',
      city: city.trim(),
      locality: locality.trim()
    });

    const token = createToken(user._id);
    return res.status(201).json({
      message: 'Registration successful.',
      token,
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
}

async function loginUser(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been deactivated by an administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = createToken(user._id);
    return res.status(200).json({
      message: 'Login successful.',
      token,
      user: formatUserResponse(user)
    });
  } catch (error) {
    next(error);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    return res.status(200).json({ user: formatUserResponse(req.user) });
  } catch (error) {
    next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { name, phone, city, locality } = req.body;

    if (!name || !phone || !city || !locality) {
      return res.status(400).json({ message: 'Name, phone, city, and locality are required.' });
    }

    req.user.name = name.trim();
    req.user.phone = phone.trim();
    req.user.city = city.trim();
    req.user.locality = locality.trim();
    await req.user.save();

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: formatUserResponse(req.user)
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  updateProfile
};
