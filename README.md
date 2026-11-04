# HealthWise - Personal Health & Wellness Platform

HealthWise is a full-stack personal wellness and health management platform built with the MERN stack (**Node.js, Express, MongoDB, and React**), secured with **bcrypt** password encryption and **JSON Web Tokens (JWT)**.

---

## 🌟 Overview & Key Modules

1. **Secure Authentication & Access Control**:
   - Distinct, segregated authentication flows for regular users and platform administrators.
   - Passwords cryptographically hashed using **bcrypt** (10 salt rounds).
   - Stateless session management powered by signed **JWT tokens** with role-based route protection (`admin` vs `user`).

2. **Personal Profile Management**:
   - Users maintain and customize their health profile (`UserId`, `Name`, `Body`, `Weight`, `Height`, `Fitness Goals`, `Activity Level`).
   - Self-service real-time profile updates via `PUT /api/user/profile`.

3. **Goal Setting & Milestone Tracking**:
   - Establish personal fitness and wellness targets (`GoalSettignId`, `GoalId`, `UserId`, `UserGoalValue`).
   - Real-time milestone progress tracking, status adjustments, and achievement logging.

4. **Fitness Tracking**:
   - Detailed activity logger for workouts, running, cycling, swimming, and yoga (`FitnessTrackerId`, `ActivityId`, `UserId`).
   - Tracks duration, distance, calories burned, date, and personal exercise notes.

5. **Curated Health Resources**:
   - Knowledge base containing expert guides, articles, workout videos, and actionable tips across **Nutrition**, **Fitness**, and **Mental Health** (`ResourceId`, `ResourceType`, `ResourceInfo`).
   - Rich media support: responsive video players (YouTube, Vimeo, MP4) and high-resolution thumbnail images.
   - Category filtering, card previews, and immersive modal reader view.

6. **Social Wellness Community**:
   - Social feed enabling members to share fitness wins, discuss routines, and motivate peers (`SocialComunityId`, `SocialComunityInfo`).
   - Activity tags, interactive cheers/likes, and community commentary.

7. **Administrator Console**:
   - Comprehensive administrative dashboard with live platform metrics (Total Users, Goals, Logged Activities, Health Resources, Community Posts).
   - User directory management: search, inspect, update member profile details, or remove accounts.
   - Resource management tab: add new articles and videos directly via the web UI without editing code, live image and video previewing, and one-click resource deletion.

---

## 🗄️ Database Architecture

The application uses MongoDB (with an automatic resilient in-memory storage fallback for offline development):

| Collection | Key Identifier | Core Attributes | Purpose |
|---|---|---|---|
| **`Users`** | `UserId` | `UserId`, `Name`, `Body`, `Weight`, `Height`, `username`, `email`, `role`, `password` | User profiles, physical attributes, and credentials |
| **`GoalsSetting`** | `GoalSettignId` | `GoalSettignId`, `GoalId`, `UserId`, `UserGoalValue`, `title`, `category`, `unit`, `status` | User-defined health & fitness targets |
| **`FitnessTracker`** | `FitnessTrackerId` | `FitnessTrackerId`, `ActivityId`, `UserId`, `activityType`, `duration`, `distance`, `calories` | Activity logs and exercise metrics |
| **`Resources`** | `ResourceId` | `ResourceId`, `ResourceType`, `ResourceInfo`, `title`, `readTime`, `tips` | Nutrition, fitness, and mental wellness guides |
| **`SocialCommunity`** | `SocialComunityId` | `SocialComunityId`, `SocialComunityInfo`, `UserId`, `authorName`, `content`, `likes`, `comments` | Social interaction and wellness feed |

---

## 📁 Clean Code Structure

The project follows a streamlined single-file design where backend and frontend logic are clearly divided by commented sections:

- **Backend ([`s.js`](file:///t:/APPS/Practice/Capstone%20Project/healthwise/s.js))**:
  - `1. CONFIGURATION & SETUP`
  - `2. DATABASE STORAGE & SCHEMAS`
  - `3. MIDDLEWARE & JWT VERIFICATION`
  - `4. AUTHENTICATION ROUTES`
  - `5. PROFILE MANAGEMENT`
  - `6. GOALS SETTING`
  - `7. FITNESS TRACKING`
  - `8. RESOURCES`
  - `9. SOCIAL COMMUNITY`
  - `10. ADMIN MANAGEMENT`
  - `11. SERVER INITIALIZATION`

- **Frontend ([`src/App.js`](file:///t:/APPS/Practice/Capstone%20Project/healthwise/src/App.js))**:
  - `1. NAVBAR COMPONENT`
  - `2. USER LOGIN COMPONENT`
  - `3. ADMIN LOGIN COMPONENT`
  - `4. USER REGISTRATION COMPONENT`
  - `5. USER DASHBOARD & PROFILE MANAGEMENT`
  - `6. GOAL SETTING COMPONENT`
  - `7. FITNESS TRACKER COMPONENT`
  - `8. RESOURCES COMPONENT`
  - `9. SOCIAL COMMUNITY COMPONENT`
  - `10. ADMIN DASHBOARD`
  - `11. ROOT APP & ROUTING`

- **Stylesheets ([`src/App.css`](file:///t:/APPS/Practice/Capstone%20Project/healthwise/src/App.css))**:
  - Clean, cohesive, responsive CSS organized by numbered section banners.

---

## 🚀 Running the Platform

### 1. Start Backend Server
```bash
npm run server
```
Runs at `http://localhost:3001`. Connects to local MongoDB automatically, or defaults to resilient in-memory storage if MongoDB is not running.

### 2. Start Frontend Application
```bash
npm start
```
Runs at `http://localhost:3000`.

### 3. Production Build
```bash
npm run build
```
Creates an optimized production bundle in the `build/` folder.
