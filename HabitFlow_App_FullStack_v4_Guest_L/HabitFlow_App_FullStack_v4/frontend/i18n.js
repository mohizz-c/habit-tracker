/* Tamil / English support. English is the source language; Tamil is applied to the DOM, toasts and server messages.
   Anything without a Tamil entry simply stays in English. Switching language reloads the page. */
(function () {
  'use strict';
  let lang = 'en';
  try { lang = localStorage.getItem('hf-lang') || ((navigator.language || '').toLowerCase().startsWith('ta') ? 'ta' : 'en'); } catch (_) { /* private mode */ }
  if (lang !== 'ta') lang = 'en';
  const TA = {
    /* auth */ 'Make every day count.': 'ஒவ்வொரு நாளையும் பயனுள்ளதாக்குங்கள்.', 'Track habits, grow streaks, earn badges and see your progress at a glance.': 'பழக்கங்களைக் கண்காணிக்கவும், தொடர்களை வளர்க்கவும், பேட்ஜ்களைப் பெறவும், முன்னேற்றத்தை ஒரே பார்வையில் காணவும்.',
    '🔥 Streaks': '🔥 தொடர்கள்', '🏆 Badges': '🏆 பேட்ஜ்கள்', '⏰ Reminders': '⏰ நினைவூட்டல்கள்', '📈 Insights': '📈 கண்ணோட்டம்', '📝 Journal': '📝 நாட்குறிப்பு', '🌙 Dark mode': '🌙 இருள் பயன்முறை',
    'Welcome back': 'மீண்டும் வருக', 'Log in to continue your streak.': 'உங்கள் தொடரைத் தொடர உள்நுழையவும்.', 'Log in': 'உள்நுழை', 'Create account': 'கணக்கை உருவாக்கு', 'Create your account': 'உங்கள் கணக்கை உருவாக்குங்கள்',
    'Start building habits that stick.': 'நிலைக்கும் பழக்கங்களை உருவாக்கத் தொடங்குங்கள்.', 'Your name': 'உங்கள் பெயர்', 'Email': 'மின்னஞ்சல்', 'Password': 'கடவுச்சொல்', 'At least 8 characters': 'குறைந்தது 8 எழுத்துகள்',
    'Forgot password?': 'கடவுச்சொல் மறந்துவிட்டதா?', 'Please fill in all fields.': 'அனைத்து புலங்களையும் நிரப்பவும்.', 'Skip to content': 'உள்ளடக்கத்திற்குச் செல்',
    /* nav */ 'Dashboard': 'முகப்பு', 'Habits': 'பழக்கங்கள்', 'Progress': 'முன்னேற்றம்', 'Badges': 'பேட்ஜ்கள்', 'Reminders': 'நினைவூட்டல்கள்', 'Profile': 'சுயவிவரம்', 'Achievements': 'சாதனைகள்', 'New habit': 'புதிய பழக்கம்', 'Add a habit': 'பழக்கத்தைச் சேர்',
    /* dashboard */ 'Add your first habit to get started.': 'தொடங்க உங்கள் முதல் பழக்கத்தைச் சேருங்கள்.', 'All done for today. Fantastic work! 🎉': 'இன்றைக்கு அனைத்தும் முடிந்தது. அருமையான வேலை! 🎉',
    'Active habits': 'செயலில் உள்ள பழக்கங்கள்', 'Current streak': 'தற்போதைய தொடர்', 'Total check-ins': 'மொத்த பதிவுகள்', 'Avg mood (30d)': 'சராசரி மனநிலை (30 நாள்)', "Today's habits": 'இன்றைய பழக்கங்கள்', 'View all →': 'அனைத்தையும் காண் →', '📝 Recent notes': '📝 சமீபத்திய குறிப்புகள்',
    'No notes yet': 'இன்னும் குறிப்புகள் இல்லை', 'Tick a habit, then tap the note icon to journal how it went.': 'பழக்கத்தைக் குறித்து, பின் குறிப்பு படத்தைத் தொட்டு எப்படி இருந்தது என்று எழுதுங்கள்.',
    'Your first habit starts here': 'உங்கள் முதல் பழக்கம் இங்கே தொடங்குகிறது', 'Add one small thing you want to do every day.': 'தினமும் செய்ய விரும்பும் ஒரு சிறிய விஷயத்தைச் சேருங்கள்.',
    'Small steps every day beat big leaps once in a while.': 'எப்போதாவது எடுக்கும் பெரிய தாவலை விட தினமும் எடுக்கும் சிறிய அடிகள் சிறந்தவை.', 'You do not rise to your goals, you fall to your systems.': 'நீங்கள் இலக்குகளுக்கு உயர்வதில்லை, உங்கள் அமைப்புகளுக்கே இறங்குகிறீர்கள்.',
    'Never miss twice. One slip is an accident, two is the start of a new habit.': 'இரண்டு முறை தவறவிடாதீர்கள். ஒரு தவறு விபத்து, இரண்டு என்றால் புதிய பழக்கத்தின் தொடக்கம்.', 'Motivation gets you started. Habit keeps you going.': 'ஊக்கம் உங்களைத் தொடங்கவைக்கும். பழக்கம் உங்களைத் தொடரவைக்கும்.',
    'Progress, not perfection.': 'முழுமை அல்ல, முன்னேற்றமே முக்கியம்.', 'Make it easy, make it obvious, make it yours.': 'எளிதாக்குங்கள், தெளிவாக்குங்கள், உங்களுடையதாக்குங்கள்.', 'Today is a good day to keep your streak alive.': 'உங்கள் தொடரை உயிர்ப்புடன் வைக்க இன்று நல்ல நாள்.',
    /* habits */ 'Search habits…': 'பழக்கங்களைத் தேடு…', 'Show archived': 'காப்பகத்தில் உள்ளவற்றைக் காட்டு', 'All': 'அனைத்தும்', 'No habits found': 'பழக்கங்கள் எதுவும் இல்லை', 'Try another search or filter.': 'வேறு தேடல் அல்லது வடிகட்டியை முயற்சிக்கவும்.',
    'Wellness': 'நலம்', 'Fitness': 'உடற்பயிற்சி', 'Learning': 'கற்றல்', 'Personal': 'தனிப்பட்டது', 'Productivity': 'உற்பத்தித்திறன்', 'Mindfulness': 'நினைவாற்றல்', 'Finance': 'நிதி', 'Creative': 'படைப்பாற்றல்', 'Social': 'சமூகம்',
    'Create a habit': 'பழக்கத்தை உருவாக்கு', 'Edit habit': 'பழக்கத்தைத் திருத்து', 'Habit name': 'பழக்கத்தின் பெயர்', 'Description (optional)': 'விளக்கம் (விருப்பம்)', 'Category': 'வகை', 'Icon': 'படம்', 'Color': 'நிறம்', 'Cancel': 'ரத்து செய்', 'Save changes': 'மாற்றங்களைச் சேமி', 'Create habit': 'பழக்கத்தை உருவாக்கு',
    'e.g. Drink 8 glasses of water': 'எ.கா. 8 குவளை தண்ணீர் குடி', 'Why does this matter to you?': 'இது உங்களுக்கு ஏன் முக்கியம்?', 'Please enter a habit name.': 'பழக்கத்தின் பெயரை உள்ளிடவும்.',
    'How did it feel today?': 'இன்று எப்படி இருந்தது?', 'Note (optional)': 'குறிப்பு (விருப்பம்)', 'Anything worth remembering?': 'நினைவில் வைக்க வேண்டியது ஏதாவது?', 'Save note': 'குறிப்பைச் சேமி', 'Note saved 📝': 'குறிப்பு சேமிக்கப்பட்டது 📝',
    'Habit completed ✅': 'பழக்கம் முடிந்தது ✅', 'Habit archived': 'பழக்கம் காப்பகப்படுத்தப்பட்டது', 'Habit restored': 'பழக்கம் மீட்கப்பட்டது', 'Habit deleted': 'பழக்கம் நீக்கப்பட்டது', 'Habit updated': 'பழக்கம் புதுப்பிக்கப்பட்டது', 'New habit added 🌱': 'புதிய பழக்கம் சேர்க்கப்பட்டது 🌱',
    'Are you sure?': 'உறுதியாக இருக்கிறீர்களா?', 'Delete': 'நீக்கு', 'Close': 'மூடு',
    /* progress */ 'Weekly activity': 'வாராந்திர செயல்பாடு', 'Last 20 weeks': 'கடந்த 20 வாரங்கள்', 'Habit overview': 'பழக்கங்களின் விவரம்', 'Less': 'குறைவு', 'More': 'அதிகம்', 'Your progress will appear here': 'உங்கள் முன்னேற்றம் இங்கே தெரியும்', 'Add habits and check them off to see charts.': 'விளக்கப்படங்களைக் காண பழக்கங்களைச் சேர்த்து குறியுங்கள்.',
    /* badges */ 'First Step': 'முதல் அடி', 'Create your first habit.': 'உங்கள் முதல் பழக்கத்தை உருவாக்குங்கள்.', 'Off to a Start': 'தொடக்கம்', 'Complete a habit for the first time.': 'முதல் முறையாக ஒரு பழக்கத்தை முடிக்கவும்.', 'Warming Up': 'சூடேறுகிறது', 'Reach a 3-day streak.': '3 நாள் தொடரை அடையுங்கள்.',
    'Week Warrior': 'வார வீரர்', 'Reach a 7-day streak.': '7 நாள் தொடரை அடையுங்கள்.', 'Unstoppable': 'தடுக்க முடியாதவர்', 'Reach a 30-day streak.': '30 நாள் தொடரை அடையுங்கள்.', 'Fifty Strong': 'ஐம்பது வலிமை', 'Log 50 check-ins in total.': 'மொத்தம் 50 பதிவுகளைச் செய்யுங்கள்.',
    'Habit Collector': 'பழக்க சேகரிப்பாளர்', 'Track 5 habits at once.': 'ஒரே நேரத்தில் 5 பழக்கங்களைக் கண்காணியுங்கள்.', 'Perfect Day': 'சிறந்த நாள்', 'Complete every active habit in one day (2+ habits).': 'ஒரே நாளில் அனைத்து செயலில் உள்ள பழக்கங்களையும் முடிக்கவும் (2+ பழக்கங்கள்).',
    /* reminders */ 'New reminder': 'புதிய நினைவூட்டல்', 'Habit': 'பழக்கம்', 'Time': 'நேரம்', 'Repeat on': 'இந்த நாட்களில் மீண்டும்', 'Add reminder': 'நினைவூட்டலைச் சேர்', 'Your reminders': 'உங்கள் நினைவூட்டல்கள்', 'No reminders yet': 'இன்னும் நினைவூட்டல்கள் இல்லை', 'Add a reminder so you never forget a habit.': 'பழக்கத்தை மறக்காமல் இருக்க நினைவூட்டலைச் சேருங்கள்.',
    'Enable notifications': 'அறிவிப்புகளை இயக்கு', '🔔 Notifications on': '🔔 அறிவிப்புகள் இயக்கத்தில்', 'In-app alerts': 'செயலிக்குள் எச்சரிக்கைகள்', 'Every day': 'தினமும்', 'On': 'இயக்கம்', 'Pick at least one day.': 'குறைந்தது ஒரு நாளைத் தேர்ந்தெடுக்கவும்.', 'Create a habit first': 'முதலில் ஒரு பழக்கத்தை உருவாக்கவும்', 'Reminders belong to a habit.': 'நினைவூட்டல்கள் ஒரு பழக்கத்திற்கு உரியவை.',
    'Reminders alert you while HabitFlow is open in a browser tab. Turn on push notifications in Profile to be reminded even when it is closed.': 'HabitFlow உலாவியில் திறந்திருக்கும்போது நினைவூட்டல்கள் எச்சரிக்கும். மூடியிருக்கும்போதும் நினைவூட்ட சுயவிவரத்தில் புஷ் அறிவிப்புகளை இயக்கவும்.',
    'Reminder added ⏰': 'நினைவூட்டல் சேர்க்கப்பட்டது ⏰', 'Reminder deleted': 'நினைவூட்டல் நீக்கப்பட்டது',
    /* profile */ 'Profile settings': 'சுயவிவர அமைப்புகள்', 'Name': 'பெயர்', 'Appearance': 'தோற்றம்', 'Light': 'ஒளி', 'Dark': 'இருள்', 'Your data': 'உங்கள் தரவு', 'Export check-ins (CSV)': 'பதிவுகளை ஏற்றுமதி செய் (CSV)', 'Change password': 'கடவுச்சொல்லை மாற்று', 'Current password': 'தற்போதைய கடவுச்சொல்', 'New password': 'புதிய கடவுச்சொல்', 'Update password': 'கடவுச்சொல்லைப் புதுப்பி',
    'Session & account': 'அமர்வு & கணக்கு', 'Log out': 'வெளியேறு', 'Delete my account': 'என் கணக்கை நீக்கு', 'Delete account': 'கணக்கை நீக்கு', 'Delete forever': 'நிரந்தரமாக நீக்கு', 'Save changes ': 'சேமி', 'Profile updated.': 'சுயவிவரம் புதுப்பிக்கப்பட்டது.', 'Profile saved': 'சுயவிவரம் சேமிக்கப்பட்டது', 'Password changed.': 'கடவுச்சொல் மாற்றப்பட்டது.', 'Password updated 🔒': 'கடவுச்சொல் புதுப்பிக்கப்பட்டது 🔒', 'Account deleted': 'கணக்கு நீக்கப்பட்டது',
    /* v4 */ 'Language': 'மொழி', 'English': 'English', 'தமிழ்': 'தமிழ்', 'Notifications': 'அறிவிப்புகள்', 'Push notifications': 'புஷ் அறிவிப்புகள்', 'Enable on this device': 'இந்தச் சாதனத்தில் இயக்கு', 'Turn off on this device': 'இந்தச் சாதனத்தில் அணை', 'Send test': 'சோதனை அனுப்பு',
    'Push notifications are not configured on this server.': 'இந்தச் சேவையகத்தில் புஷ் அறிவிப்புகள் அமைக்கப்படவில்லை.', 'This browser does not support push notifications.': 'இந்த உலாவி புஷ் அறிவிப்புகளை ஆதரிக்கவில்லை.', 'Notification permission was not granted.': 'அறிவிப்பு அனுமதி வழங்கப்படவில்லை.', 'Push notifications enabled 🔔': 'புஷ் அறிவிப்புகள் இயக்கப்பட்டன 🔔', 'Push notifications turned off': 'புஷ் அறிவிப்புகள் அணைக்கப்பட்டன', 'Test notification sent.': 'சோதனை அறிவிப்பு அனுப்பப்பட்டது.',
    '✨ AI habit ideas': '✨ AI பழக்க யோசனைகள்', 'Get ideas': 'யோசனைகளைப் பெறு', 'Thinking…': 'யோசிக்கிறது…', 'Add': 'சேர்', 'Added ✓': 'சேர்க்கப்பட்டது ✓', 'AI recommendations are not configured on this server.': 'இந்தச் சேவையகத்தில் AI பரிந்துரைகள் அமைக்கப்படவில்லை.',
    'Ask the administrator to add an AI API key (see README).': 'நிர்வாகியிடம் AI API விசையைச் சேர்க்கச் சொல்லுங்கள் (README பார்க்கவும்).', 'Only habit names, categories and completion numbers are sent to the AI provider - never your name, email or notes.': 'பழக்கங்களின் பெயர், வகை, நிறைவு எண்கள் மட்டுமே AI சேவைக்கு அனுப்பப்படும் - உங்கள் பெயர், மின்னஞ்சல், குறிப்புகள் அல்ல.',
    'The AI service could not provide suggestions right now. Please try again later.': 'AI சேவையால் இப்போது பரிந்துரைகளை வழங்க முடியவில்லை. பின்னர் முயற்சிக்கவும்.',
    'Reports': 'அறிக்கைகள்', 'Weekly PDF report': 'வாராந்திர PDF அறிக்கை', 'Monthly PDF report': 'மாதாந்திர PDF அறிக்கை', 'Report downloaded': 'அறிக்கை பதிவிறக்கப்பட்டது', 'No Tamil font is installed on the server, so this report was created in English.': 'சேவையகத்தில் தமிழ் எழுத்துரு நிறுவப்படவில்லை, எனவே இந்த அறிக்கை ஆங்கிலத்தில் உருவாக்கப்பட்டது.',
    'Advanced analytics': 'மேம்பட்ட பகுப்பாய்வு', 'Consistency (30 days)': 'சீரான தன்மை (30 நாள்)', 'Best days of the week': 'வாரத்தின் சிறந்த நாட்கள்', 'Check-ins per month': 'மாதத்திற்கான பதிவுகள்', 'Categories (30 days)': 'வகைகள் (30 நாள்)', 'Mood trend (weekly)': 'மனநிலை போக்கு (வாராந்திரம்)', 'Insights': 'கண்ணோட்டங்கள்',
    'Backup & restore': 'காப்பு & மீட்பு', 'Download my backup (JSON)': 'என் காப்புப் பிரதியைப் பதிவிறக்கு (JSON)', 'Restore from backup file': 'காப்புக் கோப்பிலிருந்து மீட்டெடு', 'Merge (keep my current habits)': 'இணை (தற்போதைய பழக்கங்களை வைத்திரு)', 'Replace everything': 'அனைத்தையும் மாற்று', 'Restore': 'மீட்டெடு', 'Backup restored.': 'காப்புப் பிரதி மீட்டெடுக்கப்பட்டது.',
    'Replace deletes your current habits, notes and reminders after the backup is loaded. Enter your password to confirm.': 'மாற்று என்பது காப்புப் பிரதி ஏற்றப்பட்ட பின் தற்போதைய பழக்கங்கள், குறிப்புகள், நினைவூட்டல்களை நீக்கும். உறுதிப்படுத்த கடவுச்சொல்லை உள்ளிடவும்.', 'That file could not be read as a HabitFlow backup.': 'அந்தக் கோப்பை HabitFlow காப்புப் பிரதியாகப் படிக்க முடியவில்லை.',
    'Services on this server': 'இந்தச் சேவையகத்தின் சேவைகள்', 'Email': 'மின்னஞ்சல்', 'AI recommendations': 'AI பரிந்துரைகள்', 'Configured': 'அமைக்கப்பட்டது', 'Not configured': 'அமைக்கப்படவில்லை', 'Dev console only (no real email is sent)': 'டெவ் கன்சோல் மட்டும் (உண்மையான மின்னஞ்சல் அனுப்பப்படாது)',
    'Please verify your email address.': 'உங்கள் மின்னஞ்சல் முகவரியை உறுதிப்படுத்தவும்.', 'Resend email': 'மின்னஞ்சலை மீண்டும் அனுப்பு', 'Verification email requested.': 'உறுதிப்படுத்தும் மின்னஞ்சல் கோரப்பட்டது.', 'Email verified. Thank you!': 'மின்னஞ்சல் உறுதிப்படுத்தப்பட்டது. நன்றி!',
    'Forgot your password?': 'கடவுச்சொல்லை மறந்துவிட்டீர்களா?', 'Enter your email and we will send you a reset link.': 'உங்கள் மின்னஞ்சலை உள்ளிடுங்கள், மீட்டமைப்பு இணைப்பை அனுப்புவோம்.', 'Send reset link': 'மீட்டமைப்பு இணைப்பை அனுப்பு', 'Choose a new password': 'புதிய கடவுச்சொல்லைத் தேர்ந்தெடுங்கள்', 'Set new password': 'புதிய கடவுச்சொல்லை அமை',
    'If an account exists for that email, a password reset link has been sent.': 'அந்த மின்னஞ்சலுக்கு கணக்கு இருந்தால், கடவுச்சொல் மீட்டமைப்பு இணைப்பு அனுப்பப்பட்டுள்ளது.', 'Password updated. You can log in now.': 'கடவுச்சொல் புதுப்பிக்கப்பட்டது. இப்போது உள்நுழையலாம்.',
    'Account created. Check your email and click the verification link, then log in.': 'கணக்கு உருவாக்கப்பட்டது. மின்னஞ்சலைப் பார்த்து உறுதிப்படுத்தும் இணைப்பை அழுத்திய பின் உள்நுழையவும்.', 'Install HabitFlow': 'HabitFlow ஐ நிறுவு',
    /* server messages */ 'Incorrect email or password.': 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறு.', 'Please verify your email address before logging in.': 'உள்நுழைவதற்கு முன் மின்னஞ்சல் முகவரியை உறுதிப்படுத்தவும்.', 'An account with this email already exists.': 'இந்த மின்னஞ்சலுடன் ஏற்கனவே கணக்கு உள்ளது.', 'Enter a valid email address.': 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.',
    'Name must be 2–50 characters.': 'பெயர் 2–50 எழுத்துகள் இருக்க வேண்டும்.', 'Password must be 8–128 characters.': 'கடவுச்சொல் 8–128 எழுத்துகள் இருக்க வேண்டும்.', 'New password must be 8–128 characters.': 'புதிய கடவுச்சொல் 8–128 எழுத்துகள் இருக்க வேண்டும்.', 'Current password is incorrect.': 'தற்போதைய கடவுச்சொல் தவறு.', 'Password is incorrect.': 'கடவுச்சொல் தவறு.',
    'Please log in first.': 'முதலில் உள்நுழையவும்.', 'Too many attempts. Try again in 15 minutes.': 'அதிக முயற்சிகள். 15 நிமிடங்களில் மீண்டும் முயற்சிக்கவும்.', 'Too many attempts. Please try again later.': 'அதிக முயற்சிகள். பின்னர் மீண்டும் முயற்சிக்கவும்.', 'Something went wrong. Please try again.': 'ஏதோ தவறு நடந்தது. மீண்டும் முயற்சிக்கவும்.', 'Habit not found.': 'பழக்கம் கிடைக்கவில்லை.',
    'This reset link is invalid or has expired.': 'இந்த மீட்டமைப்பு இணைப்பு செல்லாதது அல்லது காலாவதியானது.', 'This verification link is invalid or has expired.': 'இந்த உறுதிப்படுத்தும் இணைப்பு செல்லாதது அல்லது காலாவதியானது.', 'The email service is not configured on this server.': 'இந்தச் சேவையகத்தில் மின்னஞ்சல் சேவை அமைக்கப்படவில்லை.',
    'Security token missing or expired. Please try again.': 'பாதுகாப்பு டோக்கன் இல்லை அல்லது காலாவதியானது. மீண்டும் முயற்சிக்கவும்.', 'Request failed': 'கோரிக்கை தோல்வியடைந்தது', 'You cannot check in for a future date.': 'எதிர்கால தேதிக்குப் பதிவு செய்ய முடியாது.', 'Complete the habit for that day before adding a note.': 'குறிப்பு சேர்க்கும் முன் அந்த நாளுக்கான பழக்கத்தை முடிக்கவும்.'
  };
  const PAT = [
    [/^(\d+) habits? left today\. You can do it!$/, m => `இன்று ${m[1]} பழக்கங்கள் மீதமுள்ளன. உங்களால் முடியும்!`],
    [/^(Good morning|Good afternoon|Good evening), (.+) 👋$/, m => `${{ 'Good morning': 'காலை வணக்கம்', 'Good afternoon': 'மதிய வணக்கம்', 'Good evening': 'மாலை வணக்கம்' }[m[1]]}, ${m[2]} 👋`],
    [/^🔥 (\d+) days? streak$/, m => `🔥 ${m[1]} நாள் தொடர்`], [/^(\d+) check-ins? this week$/, m => `இந்த வாரம் ${m[1]} பதிவுகள்`], [/^Nice! 🔥 (\d+)-day streak$/, m => `அருமை! 🔥 ${m[1]} நாள் தொடர்`],
    [/^(.+) badge unlocked$/, m => m[0]], [/^(.) Badge unlocked: (.+)!$/u, m => `${m[1]} பேட்ஜ் திறக்கப்பட்டது: ${tr(m[2])}!`], [/^(\d+) of (\d+) unlocked$/, m => `${m[2]} இல் ${m[1]} திறக்கப்பட்டது`],
    [/^Earned (.+)$/, m => `பெற்றது ${m[1]}`], [/^(\d+)% of last 30 days · (\d+) check-ins?$/, m => `கடந்த 30 நாட்களில் ${m[1]}% · ${m[2]} பதிவுகள்`], [/^best (\d+)$/, m => `சிறந்தது ${m[1]}`], [/^Member since (.+)$/, m => `உறுப்பினர் ஆன நாள்: ${m[1]}`],
    [/^🏅 Best streak ever: (\d+)$/, m => `🏅 சிறந்த தொடர்: ${m[1]}`], [/^(\d+)% (done)$/, m => m[0]], [/^(\d+)\/(\d+) done$/, m => `${m[1]}/${m[2]} முடிந்தது`], [/^(.+) · (\d{2}:\d{2}) ?$/, m => m[0]],
    [/^Time for: (.+)$/, m => `நேரம் ஆகிவிட்டது: ${m[1]}`], [/^Mark (done|not done): (.+)$/, m => `${m[1] === 'done' ? 'முடிந்தது என குறி' : 'முடியவில்லை என குறி'}: ${m[2]}`], [/^Delete “(.+)” and all its history\? This cannot be undone\.$/, m => `“${m[1]}” மற்றும் அதன் அனைத்து வரலாற்றையும் நீக்கவா? இதைத் திரும்பப் பெற முடியாது.`],
    [/^(Edit|Archive|Restore|Delete) (.+)$/, m => `${{ Edit: 'திருத்து', Archive: 'காப்பகப்படுத்து', Restore: 'மீட்டெடு', Delete: 'நீக்கு' }[m[1]]} ${m[2]}`], [/^Mood (\d) of 5$/, m => `மனநிலை ${m[1]} / 5`],
    [/^(Wellness|Fitness|Learning|Personal|Productivity|Mindfulness|Finance|Creative|Social) ·$/, m => `${TA[m[1]]} ·`],
    [/^(\d+) (day|days)$/, m => `${m[1]} நாள்`], [/^Welcome to HabitFlow! 🎉$/, () => 'HabitFlow-க்கு வரவேற்கிறோம்! 🎉'], [/^(\d+) days? streak$/, m => `${m[1]} நாள் தொடர்`]
  ];
  function tr(s) {
    if (lang !== 'ta' || typeof s !== 'string') return s;
    const k = s.trim(); if (!k) return s;
    if (TA[k] !== undefined) return s.replace(k, TA[k]);
    if (k.startsWith('“') && k.endsWith('”') && TA[k.slice(1, -1)]) return s.replace(k, `“${TA[k.slice(1, -1)]}”`);
    for (const [re, fn] of PAT) { const m = k.match(re); if (m) return s.replace(k, fn(m)); }
    return s;
  }
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);
  function walk(node) {
    if (node.nodeType === 3) { const v = tr(node.nodeValue); if (v !== node.nodeValue) node.nodeValue = v; return; }
    if (node.nodeType !== 1 || SKIP.has(node.tagName)) return;
    ATTRS.forEach(a => { if (node.hasAttribute(a)) { const v = tr(node.getAttribute(a)); if (v !== node.getAttribute(a)) node.setAttribute(a, v); } });
    node.childNodes.forEach(walk);
  }
  let mo;
  function start() {
    document.documentElement.lang = lang === 'ta' ? 'ta' : 'en';
    if (lang !== 'ta') return;
    walk(document.body); document.title = tr(document.title);
    mo = new MutationObserver(list => { mo.disconnect(); list.forEach(m => { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (m.type === 'characterData') walk(m.target); else if (m.type === 'attributes') walk(m.target); }); mo.observe(document.body, OPTS); });
    mo.observe(document.body, OPTS);
  }
  const OPTS = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS };
  const INS = {
    en: { bestWeekday: 'You are most consistent on {day} ({pct}%).', worstWeekday: '{day} is your toughest day ({pct}%).', topHabit: 'Strongest habit: {title} ({pct}%).', weakHabit: 'Needs attention: {title} ({pct}%).', streakRisk: '{title} has a {n}-day streak - do it today to keep it.', trendUp: 'Up {pts} points compared with the previous week.', trendDown: 'Down {pts} points compared with the previous week.', noData: 'Not enough data yet - keep checking in!' },
    ta: { bestWeekday: '{day} அன்று நீங்கள் மிகவும் சீராக இருக்கிறீர்கள் ({pct}%).', worstWeekday: '{day} உங்களுக்கு கடினமான நாள் ({pct}%).', topHabit: 'வலுவான பழக்கம்: {title} ({pct}%).', weakHabit: 'கவனம் தேவை: {title} ({pct}%).', streakRisk: '{title} பழக்கத்தில் {n} நாள் தொடர் உள்ளது - அதைத் தக்கவைக்க இன்றே செய்யுங்கள்.', trendUp: 'முந்தைய வாரத்தை விட {pts} புள்ளிகள் உயர்வு.', trendDown: 'முந்தைய வாரத்தை விட {pts} புள்ளிகள் குறைவு.', noData: 'இன்னும் போதிய தரவு இல்லை - தொடர்ந்து பதிவு செய்யுங்கள்!' }
  };
  const WD = { en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], ta: ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'] };
  const WD_FULL = { en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], ta: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'] };
  window.HF = {
    get lang() { return lang; }, locale: lang === 'ta' ? 'ta-IN' : undefined, tr, start, wd: WD[lang], wdFull: WD_FULL[lang],
    explicit: (() => { try { return !!localStorage.getItem('hf-lang'); } catch (_) { return false; } })(),
    setLang(l) { try { localStorage.setItem('hf-lang', l); } catch (_) { /* ignore */ } location.reload(); },
    insight(i) { const p = { ...i.params }; if (p.day !== undefined) p.day = WD_FULL[lang][p.day]; return (INS[lang][i.key] || INS.en[i.key] || '').replace(/\{(\w+)\}/g, (m, k) => (p[k] !== undefined ? p[k] : m)); }
  };
})();
