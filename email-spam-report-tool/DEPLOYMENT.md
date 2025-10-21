# Deployment Configuration for Email Spam Report Tool

## Production Deployment

### Backend Deployment (Railway/Heroku/Render)

1. **Environment Variables** (Add to your hosting platform):
   ```bash
   MONGODB_URI=your_mongodb_atlas_connection_string
   NODE_ENV=production
   PORT=5000

   # Gmail API (Required)
   GMAIL_CLIENT_ID=your_production_gmail_client_id
   GMAIL_CLIENT_SECRET=your_production_gmail_client_secret

   # Outlook API (Required)
   OUTLOOK_CLIENT_ID=your_production_outlook_client_id
   OUTLOOK_CLIENT_SECRET=your_production_outlook_client_secret
   OUTLOOK_TENANT_ID=your_tenant_id

   # Yahoo API (Optional)
   YAHOO_CLIENT_ID=your_yahoo_client_id
   YAHOO_CLIENT_SECRET=your_yahoo_client_secret

   # AOL API (Optional)
   AOL_CLIENT_ID=your_aol_client_id
   AOL_CLIENT_SECRET=your_aol_client_secret

   # ProtonMail (Optional - requires IMAP setup)
   PROTON_EMAIL=your_proton_email
   PROTON_PASSWORD=your_proton_password

   # Email Notifications (Required)
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_notifications_email@gmail.com
   SMTP_PASS=your_gmail_app_password

   # CORS
   FRONTEND_URL=https://yourdomain.com

   # JWT Secret for auth (if implementing user auth)
   JWT_SECRET=your_jwt_secret
   ```

2. **Build Command**: `npm run build`
3. **Start Command**: `npm start`

### Frontend Deployment (Vercel/Netlify)

1. **Environment Variables**:
   ```bash
   NEXT_PUBLIC_API_URL=https://your-backend-domain.com
   ```

2. **Build Settings**:
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Install Command: `npm install`

### Database Setup (MongoDB Atlas)

1. Create a MongoDB Atlas cluster
2. Get connection string from Atlas dashboard
3. Whitelist your deployment IP addresses
4. Create database user with read/write permissions

### Email API Setup

#### Gmail API Setup:
1. Go to Google Cloud Console
2. Create a new project or select existing
3. Enable Gmail API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs for your domain
6. Download credentials JSON

#### Outlook API Setup:
1. Go to Azure Portal
2. Register new application
3. Add Microsoft Graph permissions (Mail.ReadWrite)
4. Get client ID, secret, and tenant ID

#### Yahoo API Setup:
1. Go to Yahoo Developer Network
2. Create application
3. Get client ID and secret
4. Configure redirect URI

#### AOL API Setup:
- Same as Yahoo (they use the same system)

#### ProtonMail Setup:
1. Enable IMAP in ProtonMail settings
2. Generate app password
3. Use IMAP credentials in backend

### Domain Setup

1. **Custom Domain** (for production):
   - Purchase domain from registrar
   - Point domain to your hosting platform
   - Configure SSL certificates

2. **Subdomain Setup** (recommended):
   - `app.yourdomain.com` → Frontend
   - `api.yourdomain.com` → Backend

### SSL/HTTPS Setup

- Enable automatic SSL on your hosting platforms
- Ensure all API calls use HTTPS in production

### Monitoring & Logging

1. **Application Monitoring**:
   - Set up error tracking (Sentry, LogRocket)
   - Monitor API response times
   - Track user analytics

2. **Database Monitoring**:
   - MongoDB Atlas monitoring
   - Connection pool monitoring
   - Query performance tracking

### Security Checklist

- [ ] All API credentials stored as environment variables
- [ ] Database credentials not hardcoded
- [ ] CORS properly configured
- [ ] Rate limiting implemented
- [ ] Input validation on all endpoints
- [ ] HTTPS enforced in production
- [ ] Database queries use parameterized statements
- [ ] API keys rotated regularly

### Backup Strategy

1. **Database Backups**:
   - MongoDB Atlas automated backups
   - Point-in-time recovery setup

2. **Application Backups**:
   - Code repository on GitHub/GitLab
   - Environment configuration documented

### Performance Optimization

1. **Frontend**:
   - Image optimization
   - Code splitting
   - Caching strategies

2. **Backend**:
   - Database indexing
   - API response caching
   - Connection pooling

### Testing Checklist

- [ ] All email provider integrations tested
- [ ] Report generation working
- [ ] Email notifications functional
- [ ] Database operations verified
- [ ] API endpoints tested
- [ ] Frontend forms validated
- [ ] Mobile responsiveness checked

### Production Launch Checklist

- [ ] Domain configured and pointing correctly
- [ ] SSL certificates installed and valid
- [ ] All environment variables set
- [ ] Database connected and accessible
- [ ] Email APIs authenticated
- [ ] SMTP service configured
- [ ] Application builds successfully
- [ ] All tests passing
- [ ] Monitoring setup complete
- [ ] Backup strategy implemented

## Development Setup

For local development, copy `.env.example` to `.env` and fill in your local credentials:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

## Deployment Commands

### Backend
```bash
cd backend
npm install
npm run build  # If using TypeScript
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run build
npm start
```

## Troubleshooting

### Common Issues:

1. **Database Connection Failed**:
   - Check MongoDB URI
   - Verify network access
   - Check authentication credentials

2. **Email API Authentication**:
   - Verify OAuth credentials
   - Check redirect URIs
   - Ensure scopes are correct

3. **Email Notifications Not Working**:
   - Check SMTP credentials
   - Verify Gmail app password
   - Check firewall settings

4. **CORS Errors**:
   - Update FRONTEND_URL in backend
   - Check API URL in frontend

### Logs Location:
- Backend: Check hosting platform logs
- Frontend: Browser developer tools
- Database: MongoDB Atlas logs

## Support

For production issues:
1. Check application logs
2. Verify environment variables
3. Test API endpoints
4. Check database connectivity
5. Verify email service status
