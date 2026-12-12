# HabitFlow guest access update

## What's new
- The welcome screen now has a **Continue as guest** option.
- Guest users can use the habit tracker without entering an email address or password.
- Guest data is stored under a separate anonymous MongoDB user record.
- A guest sees **Save progress** in the top bar. Creating an account upgrades that same guest record, preserving the guest's habits, logs, reminders and achievements.
- If email verification is enabled by the server, the guest session remains available until the verification link is used.

## Run the updated project
1. Extract this updated ZIP into a new folder, or replace the old project files with this version.
2. Keep your existing `backend/.env` settings (especially the MongoDB connection string and session secret). Do not overwrite your `.env` with a sample file.
3. In a terminal, open the `backend` folder.
4. Run `npm install` if dependencies are not installed.
5. Run `npm run dev`.
6. Open the HabitFlow frontend URL served by your backend.
7. Choose **Continue as guest** to enter without registering.
8. When ready, choose **Save progress**, enter your name, email and password, and create your account.

## Notes
- Guest accounts are stored in MongoDB like other users, with a generated internal email and a random password that is not shown to the visitor.
- The guest's data remains attached to that anonymous account until it is upgraded. Clearing browser cookies or using another browser/device will not automatically reconnect to the same guest account.
- This update was syntax-checked with Node.js. Full integration tests were not run in this environment because project dependencies were not installed here.
