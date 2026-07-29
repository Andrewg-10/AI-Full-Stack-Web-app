# AI-Full-Stack-Web-app


## Mindfull — Mental Wellness Tracker
Users sign up, log a daily mood
check-in (mood 1-10, how they're feeling, what's stressing them), and Google's
Gemini API responds with encouraging feedback, coping strategies, a positive
affirmation, and a suggestion for tomorrow. Mood history is visualized in a chart.
The AI is an assistant on top of the app, not the whole app, check ins are
saved 
## Tech stack
Client: plain HTML/CSS/JavaScript 

Server: Node.js + Express

Database: MongoDB,  stores users and mood entries

Auth: sessions with hashed passwords

AI: Google Gemini API 

Chart: Chart.js 

## How it works 
In your terminal do these commands

npm install

npm start

Visit "http://localhost:300" 

Then, Sign up / sign in. Passwords are hashed with bcrypt, and a session is stored in MongoDB.Daily check-in, the server saves the entry, sends it (plus the user's last few mood scores) to Gemini, and stores the AI's respondse alongside the entry. History: powers both the entry list and the Chart.js line chart on the dashboard/journal. Every entry route is protected by middleware.



