# NexusAI - Intelligent AI Assistant

NexusAI is a modern, intelligent AI assistant with context-aware responses. Built with Next.js frontend and Go backend, it provides a ChatGPT-like experience with freemium model support.

## 🚀 Features

- **Context-Aware AI**: Intelligent responses based on conversation context
- **Freemium Model**: 4 free messages for anonymous users, unlimited for registered users
- **Modern UI**: Beautiful, interactive interface with animations
- **Chat History**: Persistent chat sessions with sidebar navigation
- **User Authentication**: Secure JWT-based authentication
- **Responsive Design**: Works perfectly on desktop and mobile

## 🎨 Branding

- **Name**: NexusAI
- **Logo**: Modern brain/neural network design with blue-purple gradient
- **Colors**: Blue (#3B82F6) to Purple (#8B5CF6) gradient theme

## 🛠️ Tech Stack

### Frontend
- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

### Backend
- **Go** - High-performance backend
- **MongoDB** - Database
- **JWT** - Authentication
- **OpenAI API** - AI responses

## 📦 Deployment

### Frontend (Vercel/Netlify)
1. Connect your repository
2. Set build command: `npm run build`
3. Set output directory: `.next`
4. Deploy!

### Backend (Railway/Heroku/DigitalOcean)
1. Set environment variables:
   - `MONGODB_URI`
   - `OPENAI_API_KEY`
   - `JWT_SECRET`
   - `PORT=8080`

2. Deploy with Go buildpack

## 🔧 Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/nexusai
OPENAI_API_KEY=your_openai_api_key
JWT_SECRET=your_jwt_secret
PORT=8080
HOST=0.0.0.0
ANONYMOUS_MESSAGE_LIMIT=4
```

## 📱 Screenshots

- Modern chat interface with sidebar
- Interactive animations and hover effects
- Responsive design for all devices
- Professional authentication system

## 🎯 AI Capabilities

- **Code Assistant**: Programming help and debugging
- **Creative Writer**: Storytelling and content creation
- **Business Expert**: Strategy and management advice
- **AI Tutor**: Learning and education support

## 🔒 Security

- JWT-based authentication
- Password hashing with bcrypt
- CORS protection
- Input validation and sanitization

## 📈 Performance

- Fast Go backend
- Optimized React components
- Efficient MongoDB queries
- Responsive UI with smooth animations

---

**NexusAI** - Connecting intelligence, empowering creativity.