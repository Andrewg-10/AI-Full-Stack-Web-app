// Load values from the .env file (like MONGO_URI and SESSION_SECRET) into process.env
require('dotenv').config();

const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');

// Route handlers for login/signup and for saving/reading journal entries
const authRoutes = require('./routes/auth');
const entryRoutes = require('./routes/entries');

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-secret-change-me';

// Can't run without a database connection string, so if theres none then the server shuts down 
if (!MONGO_URI) {
  console.error('Missing MONGO_URI in environment. See .env.example.');
  process.exit(1);
}

// Connect to the MongoDB database
mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

const app = express();

// Lets us read JSON bodies sent from the browser (e.g. login form data)
app.use(express.json());

// Keeps users logged in across requests using a cookie and session stored in MongoDB
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: MONGO_URI, collectionName: 'sessions' }),
  cookie: {
    maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax'
  }
}));

// Any request to /api/auth/... or /api/entries/... gets handled by these route files
app.use('/api/auth', authRoutes);
app.use('/api/entries', entryRoutes);

// Folder where all the front end files like (html/css/js) live
const clientDir = path.join(__dirname, '..', 'client');

// Send the bare root URL to /homepage so the address bar is consistent
app.get('/', (req, res) => res.redirect('/homepage'));

// Landing/login page, served at /homepage so the URL doesn't expose the underlying filename
app.get('/homepage', (req, res) => {
  res.sendFile(path.join(clientDir, 'index.html'));
});

// Guard the dashboard before the static middleware can serve it directly.
// Served at /journal so the URL doesn't expose the underlying filename.
app.get('/journal', (req, res) => {
  // No session means the user isn't logged in, so bounce them back to the login page
  if (!req.session.userId) {
    return res.redirect('/homepage');
  }
  res.sendFile(path.join(clientDir, 'dashboard.html'));
});

// Prevent the static middleware below from serving the raw filenames unauthenticated
app.get('/dashboard.html', (req, res) => res.redirect('/journal'));
app.get('/index.html', (req, res) => res.redirect('/homepage'));

// Serves everything else in the client folder as is (css, js, images, etc.)
app.use(express.static(clientDir));

// Catch-all: any URL that didn't match a route above just goes to the homepage
app.get('*', (req, res) => {
  res.redirect('/homepage');
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
