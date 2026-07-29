// Handles saving, fetching, and deleting a user's mood journal entries

const express = require('express');
const Entry = require('../models/Entry');
const requireAuth = require('../middleware/requireAuth');
const { getWellnessFeedback } = require('../gemini');

const router = express.Router();

// Every route below this line requires the user to be logged in
router.use(requireAuth);

// POST /api/entries - saves a new mood check-in and gets AI feedback for it
router.post('/', async (req, res) => {
  try {
    const { mood, feeling, stressCause } = req.body;
    const moodNum = Number(mood);

    // Mood must be a number from 1-10, and the user must describe how they feel
    if (!feeling || !Number.isFinite(moodNum) || moodNum < 1 || moodNum > 10) {
      return res.status(400).json({ error: 'Mood (1-10) and a description of how you feel are required.' });
    }

    // Pull the user's last 5 mood scores so the AI has some recent context
    const recent = await Entry.find({ userId: req.session.userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('mood');
    const recentMoods = recent.map(e => e.mood).reverse();

    // Ask Gemini for feedback; if that doesn't work, save the entry anyway with a fallback message
    let aiFeedback;
    try {
      aiFeedback = await getWellnessFeedback({ mood: moodNum, feeling, stressCause, recentMoods });
    } catch (aiErr) {
      console.error('Gemini API error:', aiErr);
      aiFeedback = 'We could not reach the AI assistant right now, but your entry was saved. Please try again later for personalized feedback.';
    }

    const entry = await Entry.create({
      userId: req.session.userId,
      mood: moodNum,
      feeling,
      stressCause,
      aiFeedback
    });

    res.status(201).json(entry);
  } catch (err) {
    console.error('Create entry error:', err);
    res.status(500).json({ error: 'Something went wrong saving your entry.' });
  }
});

// GET /api/entries - returns all of the logged-in user's entries, newest first (for the list and chart)
router.get('/', async (req, res) => {
  try {
    const entries = await Entry.find({ userId: req.session.userId }).sort({ createdAt: -1 });
    res.json(entries);
  } catch (err) {
    console.error('Fetch entries error:', err);
    res.status(500).json({ error: 'Something went wrong loading your entries.' });
  }
});

// DELETE /api/entries/:id - removes one entry, but only if it belongs to the logged-in user
router.delete('/:id', async (req, res) => {
  try {
    const entry = await Entry.findOneAndDelete({ _id: req.params.id, userId: req.session.userId });
    if (!entry) {
      return res.status(404).json({ error: 'Entry not found.' });
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete entry error:', err);
    res.status(500).json({ error: 'Something went wrong deleting your entry.' });
  }
});

module.exports = router;
