const client = require('prom-client');
const register = new client.Registry();
client.collectDefaultMetrics({ register });
const httpDuration = new client.Histogram({
  name: 'habitflow_http_request_duration_seconds', help: 'HTTP request duration',
  labelNames: ['method', 'route', 'status'], buckets: [0.01, 0.05, 0.1, 0.3, 1, 3], registers: [register]
});
const checkins = new client.Counter({ name: 'habitflow_checkins_total', help: 'Habit check-ins recorded', registers: [register] });
const signups = new client.Counter({ name: 'habitflow_users_registered_total', help: 'Accounts created', registers: [register] });
const emails = new client.Counter({ name: 'habitflow_emails_sent_total', help: 'E-mails sent through SMTP', labelNames: ['type'], registers: [register] });
const pushes = new client.Counter({ name: 'habitflow_push_sent_total', help: 'Web-push notifications delivered to push services', registers: [register] });
const aiRequests = new client.Counter({ name: 'habitflow_ai_requests_total', help: 'AI recommendation requests', labelNames: ['status'], registers: [register] });
const reports = new client.Counter({ name: 'habitflow_reports_generated_total', help: 'PDF reports generated', labelNames: ['period'], registers: [register] });
const middleware = (req, res, next) => {
  const end = httpDuration.startTimer();
  res.on('finish', () => end({ method: req.method, route: req.route ? req.baseUrl + req.route.path : req.path.startsWith('/api') ? req.path.replace(/[0-9a-f]{24}/g, ':id') : 'static', status: res.statusCode }));
  next();
};
module.exports = { register, middleware, checkins, signups, emails, pushes, aiRequests, reports };
