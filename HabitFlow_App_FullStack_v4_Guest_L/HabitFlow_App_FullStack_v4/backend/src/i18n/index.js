/** Server-side texts (e-mails, push, PDF reports, AI prompt). The browser UI has its own dictionary in frontend/i18n.js. */
const LANGS = ['en', 'ta'];
const D = {
  en: {
    'email.verify.subject': 'Verify your HabitFlow email',
    'email.verify.body': 'Thanks for joining HabitFlow. Please confirm your email address to finish setting up your account.',
    'email.verify.button': 'Verify email',
    'email.verify.expires': 'This link expires in 24 hours.',
    'email.reset.subject': 'Reset your HabitFlow password',
    'email.reset.body': 'We received a request to reset your password. Use the button below to choose a new one.',
    'email.reset.button': 'Reset password',
    'email.reset.expires': 'This link expires in 1 hour.',
    'email.hello': 'Hi {name},',
    'email.ignore': 'If you did not request this, you can safely ignore this email.',
    'email.linkFallback': 'If the button does not work, copy this link into your browser:',
    'push.timeFor': '{icon} Time for: {title}',
    'push.test': 'Push notifications are working on this device.',
    'pdf.weekly': 'Weekly report', 'pdf.monthly': 'Monthly report', 'pdf.period': 'Period', 'pdf.summary': 'Summary',
    'pdf.checkins': 'Check-ins', 'pdf.completion': 'Completion', 'pdf.activeHabits': 'Active habits', 'pdf.bestStreak': 'Best streak',
    'pdf.avgMood': 'Average mood', 'pdf.daily': 'Daily activity', 'pdf.overview': 'Habit overview', 'pdf.habit': 'Habit',
    'pdf.rate': 'Rate', 'pdf.streak': 'Streak', 'pdf.insights': 'Insights', 'pdf.generated': 'Generated on', 'pdf.noData': 'No data in this period yet.',
    'pdf.days': 'days',
    'insight.bestWeekday': 'You are most consistent on {day} ({pct}%).',
    'insight.worstWeekday': '{day} is your toughest day ({pct}%).',
    'insight.topHabit': 'Strongest habit: {title} ({pct}%).',
    'insight.weakHabit': 'Needs attention: {title} ({pct}%).',
    'insight.streakRisk': '{title} has a {n}-day streak - do it today to keep it.',
    'insight.trendUp': 'Up {pts} points compared with the previous week.',
    'insight.trendDown': 'Down {pts} points compared with the previous week.',
    'insight.noData': 'Not enough data yet - keep checking in!',
    'lang.name': 'English'
  },
  ta: {
    'email.verify.subject': 'உங்கள் HabitFlow மின்னஞ்சலை உறுதிப்படுத்துங்கள்',
    'email.verify.body': 'HabitFlow-இல் இணைந்ததற்கு நன்றி. உங்கள் கணக்கு அமைப்பை முடிக்க மின்னஞ்சல் முகவரியை உறுதிப்படுத்துங்கள்.',
    'email.verify.button': 'மின்னஞ்சலை உறுதிப்படுத்து',
    'email.verify.expires': 'இந்த இணைப்பு 24 மணி நேரத்தில் காலாவதியாகும்.',
    'email.reset.subject': 'உங்கள் HabitFlow கடவுச்சொல்லை மீட்டமைக்கவும்',
    'email.reset.body': 'உங்கள் கடவுச்சொல்லை மீட்டமைக்க கோரிக்கை பெறப்பட்டது. புதிய கடவுச்சொல்லை அமைக்க கீழுள்ள பொத்தானை அழுத்தவும்.',
    'email.reset.button': 'கடவுச்சொல்லை மீட்டமை',
    'email.reset.expires': 'இந்த இணைப்பு 1 மணி நேரத்தில் காலாவதியாகும்.',
    'email.hello': 'வணக்கம் {name},',
    'email.ignore': 'இதை நீங்கள் கோரவில்லை என்றால், இந்த மின்னஞ்சலைப் புறக்கணிக்கலாம்.',
    'email.linkFallback': 'பொத்தான் வேலை செய்யவில்லை என்றால், இந்த இணைப்பை உலாவியில் ஒட்டவும்:',
    'push.timeFor': '{icon} நேரம் ஆகிவிட்டது: {title}',
    'push.test': 'இந்தச் சாதனத்தில் புஷ் அறிவிப்புகள் வேலை செய்கின்றன.',
    'pdf.weekly': 'வாராந்திர அறிக்கை', 'pdf.monthly': 'மாதாந்திர அறிக்கை', 'pdf.period': 'காலம்', 'pdf.summary': 'சுருக்கம்',
    'pdf.checkins': 'பதிவுகள்', 'pdf.completion': 'நிறைவு', 'pdf.activeHabits': 'செயலில் உள்ள பழக்கங்கள்', 'pdf.bestStreak': 'சிறந்த தொடர்',
    'pdf.avgMood': 'சராசரி மனநிலை', 'pdf.daily': 'தினசரி செயல்பாடு', 'pdf.overview': 'பழக்கங்களின் விவரம்', 'pdf.habit': 'பழக்கம்',
    'pdf.rate': 'விகிதம்', 'pdf.streak': 'தொடர்', 'pdf.insights': 'கண்ணோட்டங்கள்', 'pdf.generated': 'உருவாக்கிய நாள்', 'pdf.noData': 'இந்தக் காலத்தில் இன்னும் தரவு இல்லை.',
    'pdf.days': 'நாட்கள்',
    'insight.bestWeekday': '{day} அன்று நீங்கள் மிகவும் சீராக இருக்கிறீர்கள் ({pct}%).',
    'insight.worstWeekday': '{day} உங்களுக்கு கடினமான நாள் ({pct}%).',
    'insight.topHabit': 'வலுவான பழக்கம்: {title} ({pct}%).',
    'insight.weakHabit': 'கவனம் தேவை: {title} ({pct}%).',
    'insight.streakRisk': '{title} பழக்கத்தில் {n} நாள் தொடர் உள்ளது - அதைத் தக்கவைக்க இன்றே செய்யுங்கள்.',
    'insight.trendUp': 'முந்தைய வாரத்தை விட {pts} புள்ளிகள் உயர்வு.',
    'insight.trendDown': 'முந்தைய வாரத்தை விட {pts} புள்ளிகள் குறைவு.',
    'insight.noData': 'இன்னும் போதிய தரவு இல்லை - தொடர்ந்து பதிவு செய்யுங்கள்!',
    'lang.name': 'தமிழ்'
  }
};
const WEEKDAYS = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ta: ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி']
};
const WEEKDAYS_SHORT = {
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  ta: ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச']
};
const langOf = v => (LANGS.includes(v) ? v : 'en');
function t(lang, key, params = {}) {
  const l = langOf(lang);
  const s = D[l][key] ?? D.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m));
}
module.exports = { LANGS, langOf, t, WEEKDAYS, WEEKDAYS_SHORT, D };
