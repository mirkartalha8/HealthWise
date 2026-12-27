require('dotenv').config({ quiet: true });
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { MongoClient, ObjectId } = require('mongodb');
const dns = require('dns');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// ==========================================
// 1. CONFIGURATION & SETUP
// ==========================================
const app = express();
const PORT = process.env.PORT || 3001;
const MONGO_URL = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = process.env.DB_NAME || 'mydatabase';
const JWT_SECRET = process.env.JWT_SECRET || 'healthwise_personal_health_secret_2026';
const JWT_EXPIRES_IN = '2h';

app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// ==========================================
// 2. DATABASE STORAGE & SCHEMAS
// ==========================================
if (
  MONGO_URL.startsWith('mongodb+srv://') &&
  dns.getServers().every(s => s === '127.0.0.1' || s === '::1')
) {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
}
const client = new MongoClient(MONGO_URL);
let isMongoConnected = false;

// In-Memory Fallback Stores (Users, GoalsSetting, FitnessTracker, Resources, SocialCommunity)
let localUsers = [];
let localGoalsSetting = [];
let localFitnessTracker = [];
let localResources = [];
let localSocialCommunity = [];

// Seed Health & Wellness Resources
const SEED_RESOURCES = [
  {
    ResourceId: 'res_001',
    ResourceType: 'Nutrition',
    ResourceInfo: 'Balanced Nutrition 101: Fueling Body & Mind. Focus on whole foods, lean proteins, and balanced hydration.',
    title: 'Balanced Nutrition 101: Fueling Body & Mind',
    category: 'Nutrition',
    type: 'Article',
    readTime: '4 min read',
    summary: 'A simple guide to macronutrients, whole foods, and meal balancing for steady daily energy.',
    content: 'Prioritize a colorful plate: half vegetables and fruits, one quarter lean protein (fish, poultry, beans, or tofu), and one quarter complex whole grains. Drink at least 2.5 liters of clean water daily.',
    tips: ['Eat protein with every meal', 'Stay hydrated before you feel thirsty', 'Avoid excessive refined sugar spikes'],
    imageUrl: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=800&q=80',
    videoUrl: ''
  },
  {
    ResourceId: 'res_002',
    ResourceType: 'Fitness',
    ResourceInfo: 'Beginner 5K Running & Cardio Plan. Step-by-step progressive interval training for stamina.',
    title: 'Beginner 5K Running & Cardio Plan',
    category: 'Fitness',
    type: 'Video',
    readTime: '5 min watch',
    summary: 'A progressive interval training guide for running and cardiovascular stamina with video breakdown.',
    content: 'Start with run-walk intervals: 2 minutes brisk walk followed by 1 minute comfortable jog for 20 minutes, 3 times a week. Gradually increase jogging intervals while maintaining proper posture.',
    tips: ['Warm up dynamically for 5 minutes', 'Land midfoot under your hips', 'Rest days are when muscles adapt'],
    imageUrl: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://www.youtube.com/watch?v=kzd3vM5f2d0'
  },
  {
    ResourceId: 'res_003',
    ResourceType: 'Fitness',
    ResourceInfo: 'Cycling for Heart Health & Joint Longevity. Low-impact cardiovascular training.',
    title: 'Cycling for Heart Health & Joint Longevity',
    category: 'Fitness',
    type: 'Article',
    readTime: '3 min read',
    summary: 'Why cycling is among the best low-impact cardio workouts for sustainable knee and joint health.',
    content: 'Cycling strengthens your quadriceps, glutes, and cardiovascular system without the heavy joint impact of pavement running. Aim for 70-90 RPM cadences with moderate resistance.',
    tips: ['Keep cadence steady between 70-90 RPM', 'Adjust saddle height so your knee has a slight bend at bottom of stroke'],
    imageUrl: 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?auto=format&fit=crop&w=800&q=80',
    videoUrl: ''
  },
  {
    ResourceId: 'res_004',
    ResourceType: 'Mental Health',
    ResourceInfo: 'Mindfulness & Sleep Hygiene for Stress Relief. Evidence-based techniques to reduce cortisol.',
    title: 'Mindfulness & Sleep Hygiene for Stress Relief',
    category: 'Mental Health',
    type: 'Video',
    readTime: '4 min watch',
    summary: 'Evidence-based techniques to reduce cortisol, quiet nighttime anxiety, and sleep deeper.',
    content: 'Sleep is the master regulator of metabolic health and mental sharpness. Establish a screen-free wind-down window 45 minutes before sleep. Practice 4-7-8 box breathing to calm the nervous system.',
    tips: ['Avoid blue light 45 minutes before bedtime', 'Keep bedroom temperature cool (~68°F / 20°C)', 'Write tomorrow’s priority list to unload mental worry'],
    imageUrl: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=800&q=80',
    videoUrl: 'https://www.youtube.com/watch?v=inpok4MKVLM'
  }
];

// Helper: Case-insensitive lookup by username or email
async function findUserByIdentifier(col, identifier) {
  const trimmed = identifier.trim();
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (col) {
    return await col.findOne({
      $or: [
        { username: { $regex: new RegExp(`^${escaped}$`, 'i') } },
        { email: { $regex: new RegExp(`^${escaped}$`, 'i') } }
      ]
    });
  } else {
    return localUsers.find(
      u => u.username.toLowerCase() === trimmed.toLowerCase() ||
           u.email.toLowerCase() === trimmed.toLowerCase()
    );
  }
}

// Seed Initial Data into Collections
async function seedInitialData(db) {
  const adminPasswordHash = await bcrypt.hash('asdf@12345', 10);
  const adminDoc = {
    UserId: 'user_admin_001',
    Name: 'HealthWise Administrator',
    Body: 'Athletic / Normal',
    Weight: '74 kg',
    Height: '178 cm',
    username: 'Admin',
    email: 'admin@healthwise.com',
    password: adminPasswordHash,
    role: 'admin',
    fullName: 'HealthWise Administrator',
    age: 32,
    gender: 'Other',
    bloodGroup: 'O+',
    fitnessGoal: 'Platform administration and user health data management',
    activityLevel: 'Active',
    createdAt: new Date()
  };

  const userPasswordHash = await bcrypt.hash('User@1234', 10);
  const userDoc = {
    UserId: 'user_john_001',
    Name: 'John Doe',
    Body: 'Medium Build',
    Weight: '72 kg',
    Height: '175 cm',
    username: 'johndoe',
    email: 'john@healthwise.com',
    password: userPasswordHash,
    role: 'user',
    fullName: 'John Doe',
    age: 28,
    gender: 'Male',
    bloodGroup: 'A+',
    fitnessGoal: 'Run 5km 3x a week and drink 3L water daily',
    activityLevel: 'Moderate',
    createdAt: new Date()
  };

  if (db) {
    // 1. Users Collection
    const usersCol = db.collection('Users');
    await usersCol.deleteMany({ role: 'admin' });
    await usersCol.deleteMany({ username: { $regex: /^admin$/i } });
    await usersCol.insertOne(adminDoc);

    const existingUser = await usersCol.findOne({ username: 'johndoe' });
    let createdUser = existingUser;
    if (!existingUser) {
      const res = await usersCol.insertOne(userDoc);
      createdUser = { ...userDoc, _id: res.insertedId };
    }

    const userIdStr = createdUser.UserId || createdUser._id.toString();

    // 2. Resources Collection
    const resCol = db.collection('Resources');
    if ((await resCol.countDocuments()) === 0) {
      await resCol.insertMany(SEED_RESOURCES);
    }

    // 3. GoalsSetting Collection
    const goalsCol = db.collection('GoalsSetting');
    if ((await goalsCol.countDocuments({ UserId: userIdStr })) === 0) {
      await goalsCol.insertMany([
        {
          GoalSettignId: 'goal_set_001',
          GoalId: 'GID_101',
          UserId: userIdStr,
          UserGoalValue: '3.0 Liters Daily',
          title: 'Daily Water Hydration',
          category: 'Hydration',
          targetValue: 3,
          currentValue: 2.2,
          unit: 'Liters',
          targetDate: '2026-12-31',
          status: 'In Progress',
          createdAt: new Date()
        },
        {
          GoalSettignId: 'goal_set_002',
          GoalId: 'GID_102',
          UserId: userIdStr,
          UserGoalValue: '15.0 km Weekly',
          title: 'Weekly Running Distance',
          category: 'Running',
          targetValue: 15,
          currentValue: 10.5,
          unit: 'km',
          targetDate: '2026-11-30',
          status: 'In Progress',
          createdAt: new Date()
        }
      ]);
    }

    // 4. FitnessTracker Collection
    const fitnessCol = db.collection('FitnessTracker');
    if ((await fitnessCol.countDocuments({ UserId: userIdStr })) === 0) {
      await fitnessCol.insertMany([
        {
          FitnessTrackerId: 'fit_001',
          ActivityId: 'ACT_RUN_01',
          UserId: userIdStr,
          activityType: 'Running',
          title: 'Morning Park 5K',
          duration: 28,
          distance: 5.2,
          calories: 320,
          date: '2026-11-01',
          notes: 'Great morning pace, felt energized throughout.',
          createdAt: new Date()
        },
        {
          FitnessTrackerId: 'fit_002',
          ActivityId: 'ACT_CYC_01',
          UserId: userIdStr,
          activityType: 'Cycling',
          title: 'Weekend Trail Ride',
          duration: 45,
          distance: 14.8,
          calories: 410,
          date: '2026-10-31',
          notes: 'High cadence workout, low knee impact.',
          createdAt: new Date()
        }
      ]);
    }

    // 5. SocialCommunity Collection
    const commCol = db.collection('SocialCommunity');
    if ((await commCol.countDocuments()) === 0) {
      await commCol.insertMany([
        {
          SocialComunityId: 'comm_001',
          SocialComunityInfo: 'John Doe: Just completed a 5.2km morning run! Crushed my goal for the week.',
          UserId: userIdStr,
          authorName: 'John Doe',
          authorUsername: 'johndoe',
          content: 'Just completed a 5.2km morning run! Crushed my goal for the week. Staying hydrated and motivated! 🏃‍♂️💨',
          activityTag: 'Running',
          likes: ['user_admin_001'],
          comments: [
            { authorName: 'HealthWise Administrator', text: 'Fantastic consistency, keep it up!', createdAt: new Date() }
          ],
          createdAt: new Date()
        },
        {
          SocialComunityId: 'comm_002',
          SocialComunityInfo: 'Admin: Welcome everyone to the HealthWise community! Remember to log daily activities.',
          UserId: 'user_admin_001',
          authorName: 'HealthWise Administrator',
          authorUsername: 'Admin',
          content: 'Welcome everyone to the HealthWise personal wellness community! Remember to log your daily activities and check out our new nutrition guides in Resources.',
          activityTag: 'Wellness',
          likes: [userIdStr],
          comments: [],
          createdAt: new Date()
        }
      ]);
    }
  } else {
    // In-memory Fallback
    localUsers = localUsers.filter(u => u.role !== 'admin' && u.username.toLowerCase() !== 'admin');
    adminDoc._id = 'seed_Admin';
    localUsers.push(adminDoc);

    if (!localUsers.some(u => u.username === 'johndoe')) {
      userDoc._id = 'seed_johndoe';
      localUsers.push(userDoc);
    }

    localResources = [...SEED_RESOURCES];

    if (localGoalsSetting.length === 0) {
      localGoalsSetting = [
        {
          id: 'goal_1',
          GoalSettignId: 'goal_set_001',
          GoalId: 'GID_101',
          UserId: 'seed_johndoe',
          UserGoalValue: '3.0 Liters Daily',
          title: 'Daily Water Hydration',
          category: 'Hydration',
          targetValue: 3,
          currentValue: 2.2,
          unit: 'Liters',
          targetDate: '2026-12-31',
          status: 'In Progress',
          createdAt: new Date()
        },
        {
          id: 'goal_2',
          GoalSettignId: 'goal_set_002',
          GoalId: 'GID_102',
          UserId: 'seed_johndoe',
          UserGoalValue: '15.0 km Weekly',
          title: 'Weekly Running Distance',
          category: 'Running',
          targetValue: 15,
          currentValue: 10.5,
          unit: 'km',
          targetDate: '2026-11-30',
          status: 'In Progress',
          createdAt: new Date()
        }
      ];
    }

    if (localFitnessTracker.length === 0) {
      localFitnessTracker = [
        {
          id: 'act_1',
          FitnessTrackerId: 'fit_001',
          ActivityId: 'ACT_RUN_01',
          UserId: 'seed_johndoe',
          activityType: 'Running',
          title: 'Morning Park 5K',
          duration: 28,
          distance: 5.2,
          calories: 320,
          date: '2026-11-01',
          notes: 'Great morning pace, felt energized throughout.',
          createdAt: new Date()
        },
        {
          id: 'act_2',
          FitnessTrackerId: 'fit_002',
          ActivityId: 'ACT_CYC_01',
          UserId: 'seed_johndoe',
          activityType: 'Cycling',
          title: 'Weekend Trail Ride',
          duration: 45,
          distance: 14.8,
          calories: 410,
          date: '2026-10-31',
          notes: 'High cadence workout, low knee impact.',
          createdAt: new Date()
        }
      ];
    }

    if (localSocialCommunity.length === 0) {
      localSocialCommunity = [
        {
          id: 'post_1',
          SocialComunityId: 'comm_001',
          SocialComunityInfo: 'John Doe: Just completed a 5.2km morning run!',
          UserId: 'seed_johndoe',
          authorName: 'John Doe',
          authorUsername: 'johndoe',
          content: 'Just completed a 5.2km morning run! Crushed my goal for the week. Staying hydrated and motivated! 🏃‍♂️💨',
          activityTag: 'Running',
          likes: ['seed_Admin'],
          comments: [
            { authorName: 'HealthWise Administrator', text: 'Fantastic consistency, keep it up!', createdAt: new Date() }
          ],
          createdAt: new Date()
        },
        {
          id: 'post_2',
          SocialComunityId: 'comm_002',
          SocialComunityInfo: 'Admin: Welcome everyone to HealthWise!',
          UserId: 'seed_Admin',
          authorName: 'HealthWise Administrator',
          authorUsername: 'Admin',
          content: 'Welcome everyone to the HealthWise personal wellness community! Remember to log your daily activities and check out our new nutrition guides in Resources.',
          activityTag: 'Wellness',
          likes: ['seed_johndoe'],
          comments: [],
          createdAt: new Date()
        }
      ];
    }
  }
}

async function connectDatabase() {
  try {
    await client.connect();
    isMongoConnected = true;
    const db = client.db(DB_NAME);
    await seedInitialData(db);
  } catch (err) {
    await seedInitialData(null);
  }
}

connectDatabase();

function getDB() {
  return isMongoConnected ? client.db(DB_NAME) : null;
}

// Strip password from returned user object
function sanitize(user) {
  if (!user) return null;
  const safe = { ...user };
  delete safe.password;
  safe.id = user._id ? user._id.toString() : (user.id || user.UserId);
  safe.UserId = safe.UserId || safe.id;
  safe.Name = safe.Name || safe.fullName;
  safe.Weight = safe.Weight || safe.weight;
  safe.Height = safe.Height || safe.height;
  safe.Body = safe.Body || safe.body || 'Healthy / Normal';
  return safe;
}

// ==========================================
// 3. MIDDLEWARE & JWT VERIFICATION
// ==========================================

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ')
    ? authHeader.split(' ')[1]
    : null;

  if (!token) {
    return res.status(401).json({ success: false, message: 'Access denied: No token provided.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ success: false, message: 'Invalid or expired session. Please log in again.' });
    }
    req.user = decoded;
    next();
  });
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Access denied: Administrator privileges required.' });
  }
  next();
}

// ==========================================
// 4. AUTHENTICATION ROUTES (Users Collection)
// ==========================================

// Register Account
app.post('/register', async (req, res) => {
  const { username, email, password, fullName, age, gender, bloodGroup, height, weight, body, fitnessGoal, activityLevel } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username and password are required.' });
  }

  if (password.length < 6) {
    return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
  }

  const cleanUsername = username.trim();
  const cleanEmail = email ? email.trim().toLowerCase() : `${cleanUsername.toLowerCase()}@healthwise.local`;

  try {
    const db = getDB();
    const col = db ? db.collection('Users') : null;
    const existing = await findUserByIdentifier(col, cleanUsername);

    if (existing) {
      return res.status(409).json({ success: false, message: 'Username or email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userIdGen = 'user_' + Date.now();

    // User profile fields: UserId, Name, Body, Weight, Height
    const newUser = {
      UserId: userIdGen,
      Name: fullName ? fullName.trim() : username.trim(),
      Body: body || 'Normal / Active',
      Weight: weight ? (weight.includes('kg') ? weight : `${weight} kg`) : '70 kg',
      Height: height ? (height.includes('cm') ? height : `${height} cm`) : '175 cm',
      username: cleanUsername,
      email: cleanEmail,
      password: hashedPassword,
      role: 'user',
      fullName: fullName ? fullName.trim() : username.trim(),
      age: age ? Number(age) : 25,
      gender: gender || 'Not specified',
      bloodGroup: bloodGroup || 'O+',
      fitnessGoal: fitnessGoal || 'Stay fit and active',
      activityLevel: activityLevel || 'Moderate',
      createdAt: new Date()
    };

    if (col) {
      const result = await col.insertOne(newUser);
      newUser._id = result.insertedId;
      newUser.UserId = result.insertedId.toString();
    } else {
      newUser._id = userIdGen;
      localUsers.push(newUser);
    }

    return res.status(201).json({
      success: true,
      message: 'Account created successfully! You can now log in.',
      user: sanitize(newUser)
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ success: false, message: 'Server error during registration.' });
  }
});

// User Login
app.post('/login', async (req, res) => {
  const username = req.body.username || req.body.identifier;
  const password = req.body.password;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Username/Email and password are required.' });
  }

  try {
    const db = getDB();
    const col = db ? db.collection('Users') : null;
    const user = await findUserByIdentifier(col, username);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid username/email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid username/email or password.' });
    }

    const token = jwt.sign(
      {
        userId: user.UserId || user._id.toString(),
        username: user.username,
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: sanitize(user)
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Server error during login.' });
  }
});

// Dedicated Separate Admin Login (Role === 'admin')
app.post('/admin/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ success: false, message: 'Admin username and password are required.' });
  }

  try {
    const db = getDB();
    const col = db ? db.collection('Users') : null;
    const user = await findUserByIdentifier(col, username);

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid administrator credentials.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid administrator credentials.' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access Denied: This account is not an Administrator.' });
    }

    const token = jwt.sign(
      {
        userId: user.UserId || user._id.toString(),
        username: user.username,
        email: user.email,
        role: 'admin'
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(200).json({
      success: true,
      message: 'Admin authentication successful.',
      token,
      user: sanitize(user)
    });
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ success: false, message: 'Server error during admin login.' });
  }
});

// ==========================================
// 5. PROFILE MANAGEMENT (Users Collection)
// ==========================================

// Get Current User Profile (UserId, Name, Body, Weight, Height)
app.get('/api/user/profile', authenticateToken, async (req, res) => {
  try {
    const db = getDB();
    let user;

    if (db) {
      const q = ObjectId.isValid(req.user.userId)
        ? { $or: [{ _id: new ObjectId(req.user.userId) }, { UserId: req.user.userId }] }
        : { UserId: req.user.userId };
      user = await db.collection('Users').findOne(q);
    } else {
      user = localUsers.find(u => u.UserId === req.user.userId || u._id?.toString() === req.user.userId);
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    return res.status(200).json({ success: true, user: sanitize(user) });
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving profile.' });
  }
});

// Update Profile Details
app.put('/api/user/profile', authenticateToken, async (req, res) => {
  const { fullName, email, age, gender, bloodGroup, height, weight, body, fitnessGoal, activityLevel } = req.body;

  try {
    const db = getDB();
    const updateData = {
      Name: fullName ? fullName.trim() : undefined,
      fullName: fullName ? fullName.trim() : undefined,
      email: email ? email.trim().toLowerCase() : undefined,
      age: age ? Number(age) : undefined,
      gender: gender || undefined,
      bloodGroup: bloodGroup || undefined,
      Height: height ? height.trim() : undefined,
      height: height ? height.trim() : undefined,
      Weight: weight ? weight.trim() : undefined,
      weight: weight ? weight.trim() : undefined,
      Body: body ? body.trim() : undefined,
      fitnessGoal: fitnessGoal ? fitnessGoal.trim() : undefined,
      activityLevel: activityLevel || undefined,
      updatedAt: new Date()
    };

    Object.keys(updateData).forEach(k => updateData[k] === undefined && delete updateData[k]);

    let updated;

    if (db) {
      const col = db.collection('Users');
      const q = ObjectId.isValid(req.user.userId)
        ? { $or: [{ _id: new ObjectId(req.user.userId) }, { UserId: req.user.userId }] }
        : { UserId: req.user.userId };
      await col.updateOne(q, { $set: updateData });
      updated = await col.findOne(q);
    } else {
      const idx = localUsers.findIndex(u => u.UserId === req.user.userId || u._id?.toString() === req.user.userId);
      if (idx !== -1) {
        localUsers[idx] = { ...localUsers[idx], ...updateData };
        updated = localUsers[idx];
      }
    }

    if (!updated) {
      return res.status(404).json({ success: false, message: 'User profile not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Your personal health profile has been updated.',
      user: sanitize(updated)
    });
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ success: false, message: 'Server error updating profile.' });
  }
});

// ==========================================
// 6. GOALS SETTING (GoalsSetting Collection)
// ==========================================

// Get Goals (GoalSettignId, GoalId, UserId, UserGoalValue)
app.get('/api/goals', authenticateToken, async (req, res) => {
  try {
    const db = getDB();
    let goals = [];

    if (db) {
      goals = await db.collection('GoalsSetting').find({
        $or: [{ UserId: req.user.userId }, { userId: req.user.userId }]
      }).sort({ createdAt: -1 }).toArray();
    } else {
      goals = localGoalsSetting.filter(g => g.UserId === req.user.userId || g.userId === req.user.userId);
    }

    return res.status(200).json({
      success: true,
      goals: goals.map(g => ({
        ...g,
        id: g._id ? g._id.toString() : (g.GoalSettignId || g.id)
      }))
    });
  } catch (err) {
    console.error('Get goals error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve goals.' });
  }
});

// Create Goal
app.post('/api/goals', authenticateToken, async (req, res) => {
  const { title, category, targetValue, currentValue, unit, targetDate } = req.body;

  if (!title) {
    return res.status(400).json({ success: false, message: 'Goal title is required.' });
  }

  const goalIdStr = 'GID_' + Math.floor(100 + Math.random() * 900);
  const goalSettingIdStr = 'goal_set_' + Date.now();
  const numTarget = Number(targetValue) || 10;
  const numCurrent = Number(currentValue) || 0;

  // Goal setting entity: GoalSettignId, GoalId, UserId, UserGoalValue
  const newGoal = {
    GoalSettignId: goalSettingIdStr,
    GoalId: goalIdStr,
    UserId: req.user.userId,
    UserGoalValue: `${numTarget} ${unit || 'units'}`,
    title: title.trim(),
    category: category || 'Fitness',
    targetValue: numTarget,
    currentValue: numCurrent,
    unit: unit || 'units',
    targetDate: targetDate || '2026-12-31',
    status: numCurrent >= numTarget ? 'Completed' : 'In Progress',
    createdAt: new Date()
  };

  try {
    const db = getDB();
    if (db) {
      const result = await db.collection('GoalsSetting').insertOne(newGoal);
      newGoal._id = result.insertedId;
      newGoal.id = result.insertedId.toString();
    } else {
      newGoal.id = goalSettingIdStr;
      localGoalsSetting.push(newGoal);
    }

    return res.status(201).json({ success: true, message: 'Goal added successfully!', goal: newGoal });
  } catch (err) {
    console.error('Create goal error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create goal.' });
  }
});

// Update Goal Progress
app.put('/api/goals/:id', authenticateToken, async (req, res) => {
  const goalId = req.params.id;
  const { currentValue, status } = req.body;

  try {
    const db = getDB();
    const update = { updatedAt: new Date() };
    if (currentValue !== undefined) update.currentValue = Number(currentValue);
    if (status) update.status = status;

    if (db) {
      const q = ObjectId.isValid(goalId)
        ? { _id: new ObjectId(goalId) }
        : { $or: [{ GoalSettignId: goalId }, { id: goalId }] };
      await db.collection('GoalsSetting').updateOne(q, { $set: update });
    } else {
      const idx = localGoalsSetting.findIndex(g => g.id === goalId || g.GoalSettignId === goalId || g._id?.toString() === goalId);
      if (idx !== -1) {
        localGoalsSetting[idx] = { ...localGoalsSetting[idx], ...update };
      }
    }

    return res.status(200).json({ success: true, message: 'Goal progress updated.' });
  } catch (err) {
    console.error('Update goal error:', err);
    return res.status(500).json({ success: false, message: 'Failed to update goal.' });
  }
});

// Delete Goal
app.delete('/api/goals/:id', authenticateToken, async (req, res) => {
  const goalId = req.params.id;

  try {
    const db = getDB();
    if (db) {
      const q = ObjectId.isValid(goalId)
        ? { _id: new ObjectId(goalId) }
        : { $or: [{ GoalSettignId: goalId }, { id: goalId }] };
      await db.collection('GoalsSetting').deleteOne(q);
    } else {
      localGoalsSetting = localGoalsSetting.filter(g => !(g.id === goalId || g.GoalSettignId === goalId || g._id?.toString() === goalId));
    }

    return res.status(200).json({ success: true, message: 'Goal removed.' });
  } catch (err) {
    console.error('Delete goal error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete goal.' });
  }
});

// ==========================================
// 7. FITNESS TRACKING (FitnessTracker Collection)
// ==========================================

// Get Activities (FitnessTrackerId, ActivityId, UserId)
app.get('/api/fitness', authenticateToken, async (req, res) => {
  try {
    const db = getDB();
    let activities = [];

    if (db) {
      activities = await db.collection('FitnessTracker').find({
        $or: [{ UserId: req.user.userId }, { userId: req.user.userId }]
      }).sort({ date: -1, createdAt: -1 }).toArray();
    } else {
      activities = localFitnessTracker.filter(a => a.UserId === req.user.userId || a.userId === req.user.userId);
    }

    return res.status(200).json({
      success: true,
      activities: activities.map(a => ({
        ...a,
        id: a._id ? a._id.toString() : (a.FitnessTrackerId || a.id)
      }))
    });
  } catch (err) {
    console.error('Get activities error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve fitness activities.' });
  }
});

// Log Fitness Activity
app.post('/api/fitness', authenticateToken, async (req, res) => {
  const { activityType, title, duration, distance, calories, date, notes } = req.body;

  if (!activityType) {
    return res.status(400).json({ success: false, message: 'Activity type is required.' });
  }

  const actIdStr = 'ACT_' + Date.now();
  const trackerIdStr = 'fit_' + Date.now();

  // Fitness tracking entity: FitnessTrackerId, ActivityId, UserId
  const newActivity = {
    FitnessTrackerId: trackerIdStr,
    ActivityId: actIdStr,
    UserId: req.user.userId,
    activityType: activityType || 'Workout',
    title: title ? title.trim() : `${activityType} Workout`,
    duration: Number(duration) || 30,
    distance: Number(distance) || 0,
    calories: Number(calories) || 200,
    date: date || new Date().toISOString().split('T')[0],
    notes: notes ? notes.trim() : '',
    createdAt: new Date()
  };

  try {
    const db = getDB();
    if (db) {
      const result = await db.collection('FitnessTracker').insertOne(newActivity);
      newActivity._id = result.insertedId;
      newActivity.id = result.insertedId.toString();
    } else {
      newActivity.id = trackerIdStr;
      localFitnessTracker.unshift(newActivity);
    }

    return res.status(201).json({ success: true, message: 'Activity logged successfully!', activity: newActivity });
  } catch (err) {
    console.error('Log activity error:', err);
    return res.status(500).json({ success: false, message: 'Failed to log activity.' });
  }
});

// Delete Activity
app.delete('/api/fitness/:id', authenticateToken, async (req, res) => {
  const actId = req.params.id;

  try {
    const db = getDB();
    if (db) {
      const q = ObjectId.isValid(actId)
        ? { _id: new ObjectId(actId) }
        : { $or: [{ FitnessTrackerId: actId }, { id: actId }] };
      await db.collection('FitnessTracker').deleteOne(q);
    } else {
      localFitnessTracker = localFitnessTracker.filter(a => !(a.id === actId || a.FitnessTrackerId === actId || a._id?.toString() === actId));
    }

    return res.status(200).json({ success: true, message: 'Activity record removed.' });
  } catch (err) {
    console.error('Delete activity error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete activity.' });
  }
});

// ==========================================
// 8. RESOURCES (Resources Collection)
// ==========================================

// Get Resources (ResourceId, ResourceType, ResourceInfo)
app.get('/api/resources', authenticateToken, async (req, res) => {
  const { category } = req.query;

  try {
    const db = getDB();
    let resources = [];

    if (db) {
      const filter = category && category !== 'All' ? { category } : {};
      resources = await db.collection('Resources').find(filter).toArray();
    } else {
      resources = category && category !== 'All'
        ? localResources.filter(r => r.category === category || r.ResourceType === category)
        : localResources;
    }

    return res.status(200).json({
      success: true,
      resources: resources.map(r => ({
        ...r,
        id: r._id ? r._id.toString() : (r.ResourceId || r.id)
      }))
    });
  } catch (err) {
    console.error('Get resources error:', err);
    return res.status(500).json({ success: false, message: 'Failed to retrieve resources.' });
  }
});

// Admin Add / Upload Resource (supports Image and Video)
app.post('/api/admin/resources', authenticateToken, requireAdmin, async (req, res) => {
  const { title, category, type, readTime, summary, content, tips, imageUrl, videoUrl } = req.body;

  if (!title || (!content && !videoUrl)) {
    return res.status(400).json({ success: false, message: 'Resource title and content/video are required.' });
  }

  try {
    const db = getDB();
    const rid = 'res_' + Date.now();
    const formattedTips = Array.isArray(tips)
      ? tips.map(t => t.trim()).filter(Boolean)
      : typeof tips === 'string'
      ? tips.split('\n').map(t => t.trim()).filter(Boolean)
      : [];

    const newResource = {
      ResourceId: rid,
      ResourceType: category || 'Nutrition',
      ResourceInfo: summary ? summary.trim() : title.trim(),
      title: title.trim(),
      category: category || 'Nutrition',
      type: type || (videoUrl ? 'Video' : 'Article'),
      readTime: readTime ? readTime.trim() : (videoUrl ? '5 min watch' : '4 min read'),
      summary: summary ? summary.trim() : ((content || '').slice(0, 120) + '...'),
      content: (content || '').trim(),
      tips: formattedTips.length > 0 ? formattedTips : ['Stay consistent with your healthy habits'],
      imageUrl: imageUrl ? imageUrl.trim() : '',
      videoUrl: videoUrl ? videoUrl.trim() : '',
      uploadedBy: req.user.username,
      createdAt: new Date()
    };

    if (db) {
      const result = await db.collection('Resources').insertOne(newResource);
      return res.status(201).json({
        success: true,
        message: 'Resource published successfully!',
        resource: { ...newResource, id: result.insertedId.toString() }
      });
    } else {
      const localDoc = { ...newResource, id: rid, _id: rid };
      localResources.unshift(localDoc);
      return res.status(201).json({
        success: true,
        message: 'Resource published successfully!',
        resource: localDoc
      });
    }
  } catch (err) {
    console.error('Upload resource error:', err);
    return res.status(500).json({ success: false, message: 'Failed to upload resource.' });
  }
});

// Admin Remove / Delete Resource
app.delete('/api/admin/resources/:id', authenticateToken, requireAdmin, async (req, res) => {
  const { id } = req.params;
  try {
    const db = getDB();
    if (db) {
      const q = ObjectId.isValid(id) && id.length === 24
        ? { $or: [{ _id: new ObjectId(id) }, { ResourceId: id }] }
        : { ResourceId: id };
      await db.collection('Resources').deleteOne(q);
    } else {
      localResources = localResources.filter(r => r.ResourceId !== id && r.id !== id && r._id !== id);
    }
    return res.status(200).json({ success: true, message: 'Resource removed successfully.' });
  } catch (err) {
    console.error('Delete resource error:', err);
    return res.status(500).json({ success: false, message: 'Failed to delete resource.' });
  }
});

// ==========================================
// 9. SOCIAL COMMUNITY (SocialCommunity Collection)
// ==========================================

// Get Community Posts (SocialComunityId, SocialComunityInfo)
app.get('/api/community', authenticateToken, async (req, res) => {
  try {
    const db = getDB();
    let posts = [];

    if (db) {
      posts = await db.collection('SocialCommunity').find({}).sort({ createdAt: -1 }).toArray();
    } else {
      posts = [...localSocialCommunity];
    }

    return res.status(200).json({
      success: true,
      posts: posts.map(p => ({
        ...p,
        id: p._id ? p._id.toString() : (p.SocialComunityId || p.id)
      }))
    });
  } catch (err) {
    console.error('Get community error:', err);
    return res.status(500).json({ success: false, message: 'Failed to load community feed.' });
  }
});

// Create Post (SocialComunityId, SocialComunityInfo)
app.post('/api/community', authenticateToken, async (req, res) => {
  const { content, activityTag } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, message: 'Post content cannot be empty.' });
  }

  const commIdStr = 'comm_' + Date.now();

  // Social community entity: SocialComunityId, SocialComunityInfo
  const newPost = {
    SocialComunityId: commIdStr,
    SocialComunityInfo: `${req.user.username}: ${content.trim()}`,
    UserId: req.user.userId,
    authorName: req.user.username,
    authorUsername: req.user.username,
    content: content.trim(),
    activityTag: activityTag || 'General',
    likes: [],
    comments: [],
    createdAt: new Date()
  };

  try {
    const db = getDB();
    if (db) {
      const result = await db.collection('SocialCommunity').insertOne(newPost);
      newPost._id = result.insertedId;
      newPost.id = result.insertedId.toString();
    } else {
      newPost.id = commIdStr;
      localSocialCommunity.unshift(newPost);
    }

    return res.status(201).json({ success: true, message: 'Post shared with community!', post: newPost });
  } catch (err) {
    console.error('Post community error:', err);
    return res.status(500).json({ success: false, message: 'Failed to create post.' });
  }
});

// Like Post
app.post('/api/community/:id/like', authenticateToken, async (req, res) => {
  const postId = req.params.id;
  const currentUserId = req.user.userId;

  try {
    const db = getDB();
    if (db) {
      const q = ObjectId.isValid(postId)
        ? { _id: new ObjectId(postId) }
        : { $or: [{ SocialComunityId: postId }, { id: postId }] };
      const post = await db.collection('SocialCommunity').findOne(q);
      if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });

      const hasLiked = (post.likes || []).includes(currentUserId);
      const update = hasLiked
        ? { $pull: { likes: currentUserId } }
        : { $addToSet: { likes: currentUserId } };

      await db.collection('SocialCommunity').updateOne(q, update);
    } else {
      const post = localSocialCommunity.find(p => p.id === postId || p.SocialComunityId === postId || p._id?.toString() === postId);
      if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });
      if (!post.likes) post.likes = [];
      const idx = post.likes.indexOf(currentUserId);
      if (idx !== -1) post.likes.splice(idx, 1);
      else post.likes.push(currentUserId);
    }

    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Like post error:', err);
    return res.status(500).json({ success: false, message: 'Failed to toggle like.' });
  }
});

// Comment on Post
app.post('/api/community/:id/comment', authenticateToken, async (req, res) => {
  const postId = req.params.id;
  const { text } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ success: false, message: 'Comment text cannot be empty.' });
  }

  const commentObj = {
    authorName: req.user.username,
    text: text.trim(),
    createdAt: new Date()
  };

  try {
    const db = getDB();
    if (db) {
      const q = ObjectId.isValid(postId)
        ? { _id: new ObjectId(postId) }
        : { $or: [{ SocialComunityId: postId }, { id: postId }] };
      await db.collection('SocialCommunity').updateOne(q, { $push: { comments: commentObj } });
    } else {
      const post = localSocialCommunity.find(p => p.id === postId || p.SocialComunityId === postId || p._id?.toString() === postId);
      if (!post) return res.status(404).json({ success: false, message: 'Post not found.' });
      if (!post.comments) post.comments = [];
      post.comments.push(commentObj);
    }

    return res.status(201).json({ success: true, comment: commentObj });
  } catch (err) {
    console.error('Comment error:', err);
    return res.status(500).json({ success: false, message: 'Failed to add comment.' });
  }
});

// ==========================================
// 10. ADMIN MANAGEMENT
// ==========================================

// Get All Users
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const db = getDB();
    let allUsers = [];

    if (db) {
      allUsers = await db.collection('Users').find({}).sort({ createdAt: -1 }).toArray();
    } else {
      allUsers = [...localUsers];
    }

    return res.status(200).json({
      success: true,
      count: allUsers.length,
      users: allUsers.map(u => sanitize(u))
    });
  } catch (err) {
    console.error('Admin get users error:', err);
    return res.status(500).json({ success: false, message: 'Server error retrieving users.' });
  }
});

// Admin updates a user's details
app.put('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  const targetId = req.params.id;
  const { fullName, email, role, age, gender, bloodGroup, height, weight, body, fitnessGoal, activityLevel, newPassword } = req.body;

  try {
    const db = getDB();
    const updateData = { updatedAt: new Date() };

    if (fullName !== undefined) {
      updateData.fullName = fullName.trim();
      updateData.Name = fullName.trim();
    }
    if (email !== undefined) updateData.email = email.trim().toLowerCase();
    if (role !== undefined && ['user', 'admin'].includes(role)) updateData.role = role;
    if (age !== undefined) updateData.age = Number(age);
    if (gender !== undefined) updateData.gender = gender;
    if (bloodGroup !== undefined) updateData.bloodGroup = bloodGroup;
    if (height !== undefined) {
      updateData.height = height.trim();
      updateData.Height = height.trim();
    }
    if (weight !== undefined) {
      updateData.weight = weight.trim();
      updateData.Weight = weight.trim();
    }
    if (body !== undefined) updateData.Body = body.trim();
    if (fitnessGoal !== undefined) updateData.fitnessGoal = fitnessGoal.trim();
    if (activityLevel !== undefined) updateData.activityLevel = activityLevel;

    if (newPassword && newPassword.trim().length >= 6) {
      updateData.password = await bcrypt.hash(newPassword.trim(), 10);
    }

    let updated;

    if (db) {
      const col = db.collection('Users');
      const q = ObjectId.isValid(targetId)
        ? { _id: new ObjectId(targetId) }
        : { $or: [{ UserId: targetId }, { id: targetId }] };
      await col.updateOne(q, { $set: updateData });
      updated = await col.findOne(q);
    } else {
      const idx = localUsers.findIndex(u => u.UserId === targetId || u.id === targetId || u._id?.toString() === targetId);
      if (idx !== -1) {
        localUsers[idx] = { ...localUsers[idx], ...updateData };
        updated = localUsers[idx];
      }
    }

    if (!updated) {
      return res.status(404).json({ success: false, message: 'Target user not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'User details updated by administrator.',
      user: sanitize(updated)
    });
  } catch (err) {
    console.error('Admin update user error:', err);
    return res.status(500).json({ success: false, message: 'Server error updating user.' });
  }
});

// Admin deletes a user
app.delete('/api/admin/users/:id', authenticateToken, requireAdmin, async (req, res) => {
  const targetId = req.params.id;

  if (targetId === req.user.userId) {
    return res.status(400).json({ success: false, message: 'You cannot delete your own active administrator account.' });
  }

  try {
    const db = getDB();
    let removed = false;

    if (db) {
      const col = db.collection('Users');
      const q = ObjectId.isValid(targetId)
        ? { _id: new ObjectId(targetId) }
        : { $or: [{ UserId: targetId }, { id: targetId }] };
      const result = await col.deleteOne(q);
      removed = result.deletedCount > 0;
    } else {
      const before = localUsers.length;
      localUsers = localUsers.filter(u => !(u.UserId === targetId || u.id === targetId || u._id?.toString() === targetId));
      removed = localUsers.length < before;
    }

    if (!removed) {
      return res.status(404).json({ success: false, message: 'User not found or already deleted.' });
    }

    return res.status(200).json({ success: true, message: 'User account removed successfully.' });
  } catch (err) {
    console.error('Admin delete user error:', err);
    return res.status(500).json({ success: false, message: 'Server error deleting user.' });
  }
});

// Admin Platform Stats
app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const db = getDB();
    let totalUsers = 0;
    let totalAdmins = 0;
    let totalMembers = 0;
    let totalGoals = 0;
    let totalActivities = 0;
    let totalPosts = 0;
    let totalResources = 0;

    if (db) {
      const allUsers = await db.collection('Users').find({}).toArray();
      totalUsers = allUsers.length;
      totalAdmins = allUsers.filter(u => u.role === 'admin').length;
      totalMembers = allUsers.filter(u => u.role === 'user').length;
      totalGoals = await db.collection('GoalsSetting').countDocuments();
      totalActivities = await db.collection('FitnessTracker').countDocuments();
      totalPosts = await db.collection('SocialCommunity').countDocuments();
      totalResources = await db.collection('Resources').countDocuments();
    } else {
      totalUsers = localUsers.length;
      totalAdmins = localUsers.filter(u => u.role === 'admin').length;
      totalMembers = localUsers.filter(u => u.role === 'user').length;
      totalGoals = localGoalsSetting.length;
      totalActivities = localFitnessTracker.length;
      totalPosts = localSocialCommunity.length;
      totalResources = localResources.length;
    }

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalAdmins,
        totalMembers,
        totalGoals,
        totalActivities,
        totalPosts,
        totalResources
      }
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    return res.status(500).json({ success: false, message: 'Server error fetching stats.' });
  }
});

// ==========================================
// 11. HEALTH CHECK, STATIC BUILD & SERVER INITIALIZATION
// ==========================================
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    database: isMongoConnected ? 'mongodb' : 'in-memory'
  });
});

// Always return JSON for unknown /api routes
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found.' });
});

// Serve built React app in production (single-service deployment)
const buildDir = path.join(__dirname, 'build');
if (fs.existsSync(buildDir)) {
  app.use(express.static(buildDir));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(buildDir, 'index.html'));
    }
    return next();
  });
}

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = { app, server };
