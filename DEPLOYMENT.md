# NexusAI Deployment Guide

## 🚀 Quick Deployment

### Frontend (Vercel - Recommended)

1. **Connect Repository**
   - Go to [vercel.com](https://vercel.com)
   - Import your GitHub repository
   - Select the `frontend` folder as root directory

2. **Environment Variables** (Optional for frontend)
   - No environment variables needed for frontend
   - API calls are made to your backend URL

3. **Deploy**
   - Click "Deploy"
   - Your app will be live at `https://your-app.vercel.app`

### Backend (Railway - Recommended)

1. **Connect Repository**
   - Go to [railway.app](https://railway.app)
   - Connect your GitHub repository
   - Select the root directory

2. **Environment Variables**
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/nexusai
   OPENAI_API_KEY=your_openai_api_key_here
   JWT_SECRET=your_secure_jwt_secret_here
   PORT=8080
   HOST=0.0.0.0
   ANONYMOUS_MESSAGE_LIMIT=4
   ```

3. **Deploy**
   - Railway will automatically detect Go and deploy
   - Your API will be live at `https://your-app.railway.app`

### Update Frontend API URL

After backend deployment, update the API URL in `frontend/src/app/page.tsx`:

```typescript
const API_BASE = 'https://your-backend-url.railway.app';
```

## 🔧 Alternative Deployment Options

### Frontend Alternatives
- **Netlify**: Similar to Vercel, just connect repo
- **GitHub Pages**: For static hosting
- **AWS S3 + CloudFront**: For enterprise

### Backend Alternatives
- **Heroku**: Add Go buildpack
- **DigitalOcean App Platform**: Supports Go
- **AWS EC2**: Full control
- **Google Cloud Run**: Serverless Go

## 📊 Database Setup

### MongoDB Atlas (Recommended)
1. Create account at [mongodb.com/atlas](https://mongodb.com/atlas)
2. Create a free cluster
3. Get connection string
4. Add to environment variables

### Local MongoDB
```bash
# Install MongoDB locally
# Update MONGODB_URI to: mongodb://localhost:27017/nexusai
```

## 🔑 API Keys

### OpenAI API Key
1. Go to [platform.openai.com](https://platform.openai.com)
2. Create API key
3. Add to environment variables

### JWT Secret
Generate a secure random string:
```bash
# Generate random secret
openssl rand -base64 32
```

## 🌐 Custom Domain

### Frontend (Vercel)
1. Go to Project Settings → Domains
2. Add your domain
3. Update DNS records

### Backend (Railway)
1. Go to Project Settings → Domains
2. Add custom domain
3. Update DNS records

## 📱 Mobile App (Future)

The API is ready for mobile app development:
- RESTful endpoints
- JWT authentication
- CORS enabled
- JSON responses

## 🔒 Security Checklist

- [ ] Strong JWT secret
- [ ] MongoDB with authentication
- [ ] HTTPS enabled
- [ ] CORS properly configured
- [ ] Input validation
- [ ] Rate limiting (consider adding)

## 📈 Monitoring

### Frontend
- Vercel Analytics (built-in)
- Google Analytics
- Sentry for error tracking

### Backend
- Railway Metrics
- MongoDB Atlas monitoring
- Custom logging

## 🚀 Production Optimizations

### Frontend
- Image optimization
- Code splitting
- CDN caching
- PWA features

### Backend
- Connection pooling
- Caching layer
- Load balancing
- Database indexing

---

**NexusAI** - Ready for production deployment! 🎉


