'use client';

import { useState, useEffect, useRef } from 'react';

// TypeScript declarations for Web Speech API
interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
  resultIndex: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}
import { 
  Send, User, LogIn, LogOut, Sparkles, Brain, Code, Palette, 
  Briefcase, BookOpen, X, Plus, MessageSquare, 
  ChevronLeft, ChevronRight, Trash2, Edit3, Settings, 
  Save, Eye, EyeOff, Moon, Sun, Volume2, VolumeX,
  Paperclip, Mic, MicOff, FileText, Image, File
} from 'lucide-react';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  promptType?: string;
}

interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

interface ChatResponse {
  reply: string;
  session_id: string;
  is_anonymous: boolean;
  messages_remaining?: number;
  error?: string;
  limit_reached?: boolean;
}

interface LoginResponse {
  token: string;
  user_id: string;
}

interface PromptType {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  bgColor: string;
  description: string;
  example: string;
}

interface SavedSession {
  id: string;
  title: string;
  messages: SavedMessage[];
  createdAt: string;
  updatedAt: string;
}

interface SavedMessage {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: string;
  promptType?: string;
}

interface UserProfile {
  id: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  bio?: string;
  created_at: string;
  updated_at: string;
}

const promptTypes: PromptType[] = [
  { 
    id: 'coding', 
    name: 'Code Assistant', 
    icon: Code, 
    color: 'from-blue-500 to-cyan-500', 
    bgColor: 'bg-blue-500/10',
    description: 'Programming & Development',
    example: 'How do I implement a binary search algorithm?'
  },
  { 
    id: 'creative', 
    name: 'Creative Writer', 
    icon: Palette, 
    color: 'from-pink-500 to-purple-500', 
    bgColor: 'bg-pink-500/10',
    description: 'Storytelling & Art',
    example: 'Help me write a story about a detective'
  },
  { 
    id: 'business', 
    name: 'Business Expert', 
    icon: Briefcase, 
    color: 'from-green-500 to-emerald-500', 
    bgColor: 'bg-green-500/10',
    description: 'Strategy & Management',
    example: 'How should I structure my project team?'
  },
  { 
    id: 'tutor', 
    name: 'AI Tutor', 
    icon: BookOpen, 
    color: 'from-orange-500 to-yellow-500', 
    bgColor: 'bg-orange-500/10',
    description: 'Learning & Education',
    example: 'Explain machine learning in simple terms'
  },
];

export default function InteractiveAIChat() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [messagesRemaining, setMessagesRemaining] = useState<number | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [loginCredentials, setLoginCredentials] = useState({ username: '', password: '' });
  const [signupData, setSignupData] = useState({ username: '', email: '', password: '', first_name: '', last_name: '' });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showWelcome, setShowWelcome] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [, setUserProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [settings, setSettings] = useState({
    theme: 'light',
    soundEnabled: true,
    autoSave: true,
    messageLimit: 4
  });
  const [showPassword, setShowPassword] = useState(false);
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    first_name: '',
    last_name: '',
    bio: ''
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showFilePreview, setShowFilePreview] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const API_BASE = 'http://localhost:8080';

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    loadSessions();
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      setIsLoggedIn(true);
    }
    
    // Load theme from localStorage
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
      setSettings(prev => ({ ...prev, theme: savedTheme as 'light' | 'dark' }));
    } else {
      // Set default theme to light if no saved theme
      setSettings(prev => ({ ...prev, theme: 'light' }));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') return;
    
    // Apply theme to document
    const root = document.documentElement;
    const body = document.body;
    
    // Force remove all theme classes first
    root.classList.remove('dark', 'light');
    body.classList.remove('dark', 'light');
    
    if (settings.theme === 'dark') {
      root.classList.add('dark');
      body.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else {
      root.classList.add('light');
      body.classList.add('light');
      root.style.colorScheme = 'light';
    }
    
    // Force a re-render by adding a data attribute
    root.setAttribute('data-theme', settings.theme);
    
    // Save theme to localStorage
    localStorage.setItem('theme', settings.theme);
    
    // Force CSS recalculation
    body.style.display = 'none';
    body.offsetHeight; // Trigger reflow
    body.style.display = '';
  }, [settings.theme]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadSessions = () => {
    const savedSessions = localStorage.getItem('chatSessions');
    if (savedSessions) {
      const parsedSessions = JSON.parse(savedSessions).map((session: SavedSession) => ({
        ...session,
        createdAt: new Date(session.createdAt),
        updatedAt: new Date(session.updatedAt),
        messages: session.messages.map((msg: SavedMessage) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }))
      }));
      setSessions(parsedSessions);
      if (parsedSessions.length > 0 && !currentSessionId) {
        setCurrentSessionId(parsedSessions[0].id);
        setMessages(parsedSessions[0].messages);
        setShowWelcome(parsedSessions[0].messages.length === 0);
      }
    } else {
      // If no saved sessions, create a default one
      createNewSession();
    }
  };

  const saveSessions = (newSessions: ChatSession[]) => {
    localStorage.setItem('chatSessions', JSON.stringify(newSessions));
    setSessions(newSessions);
  };

  const createNewSession = () => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Chat',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const newSessions = [newSession, ...sessions];
    saveSessions(newSessions);
    setCurrentSessionId(newSession.id);
    setMessages([]);
    setShowWelcome(true);
  };

  const switchSession = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setCurrentSessionId(sessionId);
      setMessages(session.messages);
      setShowWelcome(session.messages.length === 0);
    }
  };

  const deleteSession = (sessionId: string) => {
    const newSessions = sessions.filter(s => s.id !== sessionId);
    saveSessions(newSessions);
    
    if (currentSessionId === sessionId) {
      if (newSessions.length > 0) {
        switchSession(newSessions[0].id);
      } else {
        createNewSession();
      }
    }
  };

  const updateSessionTitle = (sessionId: string, title: string) => {
    const newSessions = sessions.map(session => 
      session.id === sessionId 
        ? { ...session, title, updatedAt: new Date() }
        : session
    );
    saveSessions(newSessions);
  };

  const detectPromptType = (message: string): string => {
    const lowerMessage = message.toLowerCase();
    if (lowerMessage.includes('code') || lowerMessage.includes('programming') || lowerMessage.includes('function') || lowerMessage.includes('algorithm')) {
      return 'coding';
    } else if (lowerMessage.includes('story') || lowerMessage.includes('creative') || lowerMessage.includes('write') || lowerMessage.includes('imagine')) {
      return 'creative';
    } else if (lowerMessage.includes('business') || lowerMessage.includes('strategy') || lowerMessage.includes('management') || lowerMessage.includes('project')) {
      return 'business';
    } else if (lowerMessage.includes('learn') || lowerMessage.includes('explain') || lowerMessage.includes('teach') || lowerMessage.includes('understand')) {
      return 'tutor';
    }
    return 'default';
  };

  const handleLogin = async () => {
    try {
      const response = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(loginCredentials),
      });

      if (response.ok) {
        const data: LoginResponse = await response.json();
        setToken(data.token);
        setIsLoggedIn(true);
        setShowLogin(false);
        setMessagesRemaining(null);
        localStorage.setItem('token', data.token);
      } else {
        // Try to get the specific error message from the response
        let errorMessage = 'Login failed. Please try again.';
        try {
          const errorData = await response.json();
          if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch {
          // If we can't parse the error response, use the default message
        }
        alert(errorMessage);
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Login failed. Please try again.');
    }
  };

  const handleSignup = async () => {
    try {
      const response = await fetch(`${API_BASE}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(signupData),
      });

      if (response.ok) {
        const data: LoginResponse = await response.json();
        setToken(data.token);
        setIsLoggedIn(true);
        setShowLogin(false);
        setIsSignup(false);
        setMessagesRemaining(null);
        localStorage.setItem('token', data.token);
      } else {
        // Try to get the specific error message from the response
        let errorMessage = 'Signup failed. Please check your details and try again.';
        try {
          const errorData = await response.json();
          if (errorData.message) {
            errorMessage = errorData.message;
          }
        } catch {
          // If we can't parse the error response, use the default message
        }
        alert(errorMessage);
      }
    } catch (error) {
      console.error('Signup error:', error);
      alert('Signup failed. Please try again.');
    }
  };

  const handleLogout = () => {
    setToken(null);
    setIsLoggedIn(false);
    setMessagesRemaining(null);
    setUserProfile(null);
    localStorage.removeItem('token');
    setMessages([]);
    setShowWelcome(true);
  };

  const fetchUserProfile = async () => {
    if (!token) return;
    
    setProfileLoading(true);
    try {
      const response = await fetch(`${API_BASE}/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const profile = await response.json();
        setUserProfile(profile);
        setProfileData({
          username: profile.username || '',
          email: profile.email || '',
          first_name: profile.first_name || '',
          last_name: profile.last_name || '',
          bio: profile.bio || ''
        });
        console.log('Profile loaded:', profile);
      } else {
        console.error('Failed to fetch profile:', response.status);
        alert('Failed to load profile data. Please try again.');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
      alert('Error loading profile data. Please check your connection.');
    } finally {
      setProfileLoading(false);
    }
  };

  const updateProfile = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API_BASE}/profile/update`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(profileData)
      });

      if (response.ok) {
        const updatedProfile = await response.json();
        setUserProfile(updatedProfile);
        alert('Profile updated successfully!');
      } else {
        alert('Failed to update profile. Please try again.');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
      alert('Failed to update profile. Please try again.');
    }
  };

  const changePassword = async () => {
    if (!token) return;

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert('New passwords do not match!');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/profile/change-password`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          current_password: passwordData.currentPassword,
          new_password: passwordData.newPassword
        })
      });

      if (response.ok) {
        alert('Password changed successfully!');
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        alert('Failed to change password. Please check your current password.');
      }
    } catch (error) {
      console.error('Error changing password:', error);
      alert('Failed to change password. Please try again.');
    }
  };

  // File handling functions
  const handleFileSelect = (files: FileList | null) => {
    if (!files) return;
    
    const newFiles = Array.from(files).filter(file => {
      const maxSize = 10 * 1024 * 1024; // 10MB
      const allowedTypes = [
        'image/', 'text/', 'application/pdf', 
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      ];
      
      if (file.size > maxSize) {
        alert(`File "${file.name}" is too large. Maximum size is 10MB.`);
        return false;
      }
      
      if (!allowedTypes.some(type => file.type.startsWith(type))) {
        alert(`File type "${file.type}" is not supported. Please select images, text files, PDFs, or Office documents.`);
        return false;
      }
      
      return true;
    });
    
    if (newFiles.length > 0) {
      setAttachedFiles(prev => [...prev, ...newFiles]);
      setShowFilePreview(true);
      console.log(`Added ${newFiles.length} file(s):`, newFiles.map(f => f.name));
    }
  };

  const removeFile = (index: number) => {
    setAttachedFiles(prev => prev.filter((_, i) => i !== index));
    if (attachedFiles.length === 1) {
      setShowFilePreview(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  // Voice recording functions
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        await processAudioToText();
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Could not access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    
    // Also stop any active speech recognition
    if (window.SpeechRecognition || window.webkitSpeechRecognition) {
      // The speech recognition will be stopped when the promise resolves
      // This prevents the "aborted" error from showing in console
    }
  };

  const processAudioToText = async () => {
    try {
      // Use Web Speech API for real speech-to-text
      if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();
        
        recognition.continuous = true; // Changed to true for better capture
        recognition.interimResults = true; // Show interim results
        recognition.lang = 'en-US';
        recognition.maxAlternatives = 1;
        
        return new Promise<void>((resolve, reject) => {
          let finalTranscript = '';
          const timeoutId: NodeJS.Timeout = setTimeout(() => {
            recognition.stop();
            resolve();
          }, 30000); // 30 seconds timeout
          
          recognition.onresult = (event) => {
            let interimTranscript = '';
            
            for (let i = event.resultIndex; i < event.results.length; i++) {
              const transcript = event.results[i][0].transcript;
              if (event.results[i].isFinal) {
                finalTranscript += transcript;
              } else {
                interimTranscript += transcript;
              }
            }
            
            // Update input with interim results for real-time feedback
            if (interimTranscript) {
              setInputMessage(prev => {
                const baseText = prev.replace(/\[.*?\]$/, '').trim(); // Remove any previous interim text
                return baseText + (baseText ? ' ' : '') + interimTranscript;
              });
            }
          };
          
          recognition.onerror = (event) => {
            // Handle different error types more gracefully
            switch (event.error) {
              case 'no-speech':
                // Don't log or alert for no-speech - it's common and handled gracefully
                break;
              case 'aborted':
                // Don't log or alert for aborted - it's expected when user stops recording
                break;
              case 'audio-capture':
                console.error('Microphone not accessible:', event.error);
                alert('Microphone not accessible. Please check your microphone permissions.');
                break;
              case 'not-allowed':
                console.error('Microphone access denied:', event.error);
                alert('Microphone access denied. Please allow microphone access and try again.');
                break;
              case 'network':
                console.error('Network error:', event.error);
                alert('Network error occurred. Please check your internet connection.');
                break;
              default:
                console.error('Speech recognition error:', event.error);
                alert(`Speech recognition failed: ${event.error}. Please try again.`);
            }
            
            clearTimeout(timeoutId); // Clear the timeout on error
            if (event.error !== 'no-speech' && event.error !== 'aborted') {
              reject(event.error);
            } else {
              resolve(); // Don't reject for no-speech or aborted, just resolve
            }
          };
          
          recognition.onend = () => {
            clearTimeout(timeoutId); // Clear the timeout
            if (finalTranscript.trim()) {
              // Clean up any interim text and add final transcript
              setInputMessage(prev => {
                const baseText = prev.replace(/\[.*?\]$/, '').trim();
                return baseText + (baseText ? ' ' : '') + finalTranscript.trim();
              });
            } else {
              // If no speech was detected, show a helpful message
              setInputMessage(prev => prev + (prev ? ' ' : '') + '[No speech detected - please try again]');
            }
            resolve();
          };
          
          recognition.onstart = () => {
            console.log('Speech recognition started');
            setInputMessage(prev => prev + (prev ? ' ' : '') + '[Listening...]');
          };
          
          recognition.start();
        });
      } else {
        // Fallback for browsers without speech recognition
        alert('Speech recognition not supported in this browser. Please use Chrome or Edge.');
        const fallbackText = "Voice message: [Speech recognition not available]";
        setInputMessage(prev => prev + (prev ? ' ' : '') + fallbackText);
      }
    } catch (error) {
      console.error('Error processing audio:', error);
      alert('Failed to process voice message. Please try again.');
    }
  };

  const getFileIcon = (file: File) => {
    if (file.type.startsWith('image/')) return Image;
    if (file.type.startsWith('text/')) return FileText;
    return File;
  };

  const sendMessage = async () => {
    console.log('Send button clicked', { inputMessage: inputMessage.trim(), isLoading, currentSessionId, attachedFiles: attachedFiles.length });
    
    if ((!inputMessage.trim() && attachedFiles.length === 0) || isLoading || !currentSessionId) {
      console.log('Message send blocked:', { 
        hasMessage: !!inputMessage.trim(), 
        hasFiles: attachedFiles.length > 0,
        isLoading, 
        hasSessionId: !!currentSessionId 
      });
      return;
    }

    const promptType = detectPromptType(inputMessage);
    
    // Process attached files and create file descriptions
    let fileDescriptions = '';
    if (attachedFiles.length > 0) {
      fileDescriptions = '\n\n📎 Attached Files:\n';
      for (const file of attachedFiles) {
        fileDescriptions += `• ${file.name} (${(file.size / 1024).toFixed(1)}KB, ${file.type})\n`;
      }
    }
    
    const messageContent = inputMessage + fileDescriptions;
    
    const userMessage: Message = {
      id: Date.now().toString(),
      content: messageContent,
      role: 'user',
      timestamp: new Date(),
      promptType,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputMessage('');
    setAttachedFiles([]);
    setShowFilePreview(false);
    setIsLoading(true);
    setShowWelcome(false);

    // Update session title if it's the first user message
    if (messages.filter(m=>m.role==='user').length === 0) {
      const title = inputMessage.length > 30 ? inputMessage.substring(0, 30) + '...' : inputMessage;
      updateSessionTitle(currentSessionId, title);
    }

    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({ message: inputMessage }),
      });

      // Check if response is ok
      if (!response.ok) {
        // Handle non-200 responses (like 429 Too Many Requests)
        if (response.status === 429 || response.status === 403) {
          const limitMessage: Message = {
            id: (Date.now() + 1).toString(),
            content: '🎯 You\'ve reached the free limit of 4 messages! Sign up now for unlimited access to our AI assistant.',
            role: 'assistant',
            timestamp: new Date(),
            promptType: 'limit',
          };
          const finalMessages = [...newMessages, limitMessage];
          setMessages(finalMessages);
          setShowLogin(true);
          setIsSignup(true);
          
          // Update session with messages
          const updatedSessions = sessions.map(session => 
            session.id === currentSessionId 
              ? { ...session, messages: finalMessages, updatedAt: new Date() }
              : session
          );
          saveSessions(updatedSessions);
          return;
        } else {
          // Read server error text and show friendly message
          let serverText = '';
          try {
            serverText = await response.text();
          } catch {}

          const friendly = `⚠️ Server error (${response.status}). ${serverText || 'Please try again or login for unlimited access.'}`;
          const errMsg: Message = {
            id: (Date.now() + 1).toString(),
            content: friendly,
            role: 'assistant',
            timestamp: new Date(),
            promptType: 'error',
          };
          const finalMessages = [...newMessages, errMsg];
          setMessages(finalMessages);

          const updatedSessions = sessions.map(session => 
            session.id === currentSessionId 
              ? { ...session, messages: finalMessages, updatedAt: new Date() }
              : session
          );
          saveSessions(updatedSessions);
          return;
        }
      }

      // Try to parse JSON response; if it fails, show friendly message
      let data: ChatResponse | null = null;
      try {
        data = await response.json();
      } catch (jsonError) {
        console.error('JSON parsing error:', jsonError);
        const friendly = '⚠️ The server returned an unexpected response. Please try again in a moment or login for unlimited access.';
        const errMsg: Message = {
          id: (Date.now() + 1).toString(),
          content: friendly,
          role: 'assistant',
          timestamp: new Date(),
          promptType: 'error',
        };
        const finalMessages = [...newMessages, errMsg];
        setMessages(finalMessages);
        const updatedSessions = sessions.map(session => 
          session.id === currentSessionId 
            ? { ...session, messages: finalMessages, updatedAt: new Date() }
            : session
        );
        saveSessions(updatedSessions);
        return;
      }

      if (!data) {
        return;
      }

      if (data && data.error && data.limit_reached) {
        const limitMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: '🎯 You\'ve reached the free limit of 4 messages! Sign up now for unlimited access to our AI assistant.',
          role: 'assistant',
          timestamp: new Date(),
          promptType: 'limit',
        };
        const finalMessages = [...newMessages, limitMessage];
        setMessages(finalMessages);
        setShowLogin(true);
        
        // Update session with messages
        const updatedSessions = sessions.map(session => 
          session.id === currentSessionId 
            ? { ...session, messages: finalMessages, updatedAt: new Date() }
            : session
        );
        saveSessions(updatedSessions);
      } else if (data && data.reply) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: data.reply,
          role: 'assistant',
          timestamp: new Date(),
          promptType,
        };
        const finalMessages = [...newMessages, aiMessage];
        setMessages(finalMessages);
        setMessagesRemaining((data.messages_remaining ?? null));
        
        // Update session with messages
        const updatedSessions = sessions.map(session => {
          if (session.id !== currentSessionId) return session;
          const firstUser = finalMessages.find(m=>m.role==='user');
          const title = session.title && session.title !== 'New Chat' ? session.title : (firstUser ? (firstUser.content.length>30? firstUser.content.slice(0,30)+'…': firstUser.content) : session.title);
          return { ...session, title, messages: finalMessages, updatedAt: new Date() };
        });
        saveSessions(updatedSessions);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: '🚫 Connection Error: Please make sure the backend server is running on port 8080.',
        role: 'assistant',
        timestamp: new Date(),
        promptType: 'error',
      };
      const finalMessages = [...newMessages, errorMessage];
      setMessages(finalMessages);
      
      // Update session with messages
      const updatedSessions = sessions.map(session => 
        session.id === currentSessionId 
          ? { ...session, messages: finalMessages, updatedAt: new Date() }
          : session
      );
      saveSessions(updatedSessions);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handlePromptClick = (prompt: PromptType) => {
    setInputMessage(prompt.example);
    setShowWelcome(false);
  };

  const getPromptTypeInfo = (type: string) => {
    return promptTypes.find(p => p.id === type) || promptTypes[0];
  };

  const currentSession = sessions.find(s => s.id === currentSessionId);

  return (
    <div className={`flex h-screen ${settings.theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-80' : 'w-0'} transition-all duration-300 ${settings.theme === 'dark' ? 'bg-gray-800' : 'bg-white'} border-r ${settings.theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} overflow-hidden`}>
        <div className="h-full flex flex-col">
          {/* Sidebar Header */}
          <div className={`p-4 border-b ${settings.theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={createNewSession}
                className="group flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95"
              >
                <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200" />
                <span>New Chat</span>
              </button>
            </div>
            
          </div>

          {/* Chat History */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="space-y-2">
              {sessions.map((session) => {
                const firstMsg = session.messages.find(m => m.role === 'user');
                const derivedTitle = session.title && session.title !== 'New Chat'
                  ? session.title
                  : (firstMsg ? (firstMsg.content.length > 30 ? firstMsg.content.slice(0, 30) + '…' : firstMsg.content) : 'New Chat');
                const preview = session.messages.length > 0
                  ? (session.messages[session.messages.length - 1].content.length > 40
                      ? session.messages[session.messages.length - 1].content.slice(0, 40) + '…'
                      : session.messages[session.messages.length - 1].content)
                  : '';

                return (
                <div
                  key={session.id}
                  className={`group relative p-3 rounded-lg cursor-pointer transition-all duration-200 ${
                    currentSessionId === session.id
                      ? `${settings.theme === 'dark' ? 'bg-blue-900/20 border border-blue-700' : 'bg-blue-50 border border-blue-200'} shadow-md hover:shadow-lg`
                      : `${settings.theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'} hover:shadow-sm hover:scale-[1.02]`
                  }`}
                  onClick={() => switchSession(session.id)}
                >
                  <div className="flex items-center space-x-3">
                    <MessageSquare className="w-4 h-4 text-gray-500 group-hover:text-blue-500 transition-colors duration-200" />
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate transition-colors duration-200 ${settings.theme === 'dark' ? 'text-gray-100 group-hover:text-blue-400' : 'text-gray-900 group-hover:text-blue-600'}`}>{derivedTitle}</p>
                      <p className={`text-xs truncate transition-colors duration-200 ${settings.theme === 'dark' ? 'text-gray-400 group-hover:text-gray-300' : 'text-gray-500 group-hover:text-gray-600'}`}>{preview || session.updatedAt.toLocaleDateString()}</p>
                    </div>
                  </div>
                  
                  {/* Session Actions */}
                  <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex items-center space-x-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const newTitle = prompt('Enter new title:', session.title);
                          if (newTitle && newTitle.trim()) {
                            updateSessionTitle(session.id, newTitle.trim());
                          }
                        }}
                        className="p-1 text-gray-400 hover:text-blue-500 transition-colors"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (confirm('Delete this chat?')) {
                            deleteSession(session.id);
                          }
                        }}
                        className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              )})}
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className={`${settings.theme === 'dark' ? 'bg-gray-800' : 'bg-white'} border-b ${settings.theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} px-6 py-4`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 transition-all duration-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg hover:scale-105"
              >
                {sidebarOpen ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
              </button>
              
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105">
                  <Brain className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className={`text-lg font-semibold ${settings.theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                    {currentSession?.title || 'NexusAI'}
                  </h1>
                  <p className={`text-sm ${settings.theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>
                    {isLoggedIn ? 'Unlimited messages' : `${messagesRemaining ?? 4} messages remaining`}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Status Indicator */}
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-sm text-gray-500">Online</span>
              </div>
              
              {/* Authentication Section */}
              <div className="flex items-center space-x-3">
                {isLoggedIn ? (
                  <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-2 px-3 py-2 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 rounded-lg border border-green-200 dark:border-green-700">
                      <div className="w-6 h-6 bg-gradient-to-r from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                        <User className="w-3 h-3 text-white" />
                      </div>
                      <span className="text-sm font-medium text-green-700 dark:text-green-300">Premium</span>
                    </div>
                    <button
                      onClick={() => {
                        setShowSettings(true);
                        if (isLoggedIn) {
                          fetchUserProfile();
                        }
                      }}
                      className="p-2 text-gray-500 hover:text-blue-500 transition-all duration-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg hover:scale-105"
                      title="Settings"
                    >
                      <Settings className="w-4 h-4" />
                    </button>
                    <button
                      onClick={handleLogout}
                      className="p-2 text-gray-500 hover:text-red-500 transition-all duration-200 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg hover:scale-105"
                      title="Logout"
                    >
                      <LogOut className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => setShowLogin(true)}
                      className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                      <LogIn className="w-4 h-4" />
                      <span className="text-sm font-medium">Sign In</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowLogin(true);
                        setIsSignup(true);
                      }}
                      className="px-4 py-2 bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-all duration-200 hover:scale-105 shadow-sm hover:shadow-md"
                    >
                      <span className="text-sm font-medium">Sign Up</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Messages */}
        <div className={`flex-1 overflow-y-auto ${settings.theme === 'dark' ? 'bg-gray-900' : 'bg-gray-50'}`}>
          <div className="max-w-4xl mx-auto px-6 py-8">
            {showWelcome && messages.length === 0 && (
              <div className="text-center py-16">
                <div className="mb-8">
                  <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl animate-bounce hover:animate-pulse hover:scale-110 transition-all duration-300 cursor-pointer group">
                    <Brain className="w-12 h-12 text-white group-hover:rotate-12 transition-transform duration-300" />
                  </div>
                  <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4 animate-fade-in">
                    Welcome to NexusAI
                  </h2>
                  <p className={`text-xl mb-8 animate-fade-in-delay ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`}>
                    Your intelligent assistant with context-aware responses
                  </p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                  {promptTypes.map((type, index) => {
                    const IconComponent = type.icon;
                    return (
                      <div
                        key={type.id}
                        className={`group p-6 rounded-2xl border transition-all duration-300 hover:scale-105 hover:-translate-y-1 cursor-pointer animate-fade-in-up ${settings.theme === 'dark' ? 'bg-gray-800 border-gray-700 hover:shadow-xl hover:shadow-blue-400/10' : 'bg-white border-gray-200 hover:shadow-xl hover:shadow-blue-500/10'}`}
                        style={{ animationDelay: `${index * 0.1}s` }}
                        onClick={() => handlePromptClick(type)}
                      >
                        <div className={`w-16 h-16 bg-gradient-to-r ${type.color} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg group-hover:shadow-xl`}>
                          <IconComponent className="w-8 h-8 text-white group-hover:animate-pulse" />
                        </div>
                        <h3 className={`text-xl font-semibold mb-2 transition-colors duration-200 ${settings.theme === 'dark' ? 'text-gray-100 group-hover:text-blue-400' : 'text-gray-900 group-hover:text-blue-600'}`}>{type.name}</h3>
                        <p className={`mb-3 transition-colors duration-200 ${settings.theme === 'dark' ? 'text-gray-300 group-hover:text-gray-200' : 'text-gray-600 group-hover:text-gray-700'}`}>{type.description}</p>
                        <p className={`text-sm italic transition-colors duration-200 ${settings.theme === 'dark' ? 'text-gray-400 group-hover:text-gray-300' : 'text-gray-500 group-hover:text-gray-600'}`}>&ldquo;{type.example}&rdquo;</p>
                        <div className="mt-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="w-full h-1 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left"></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {messages.map((message) => {
              const promptInfo = getPromptTypeInfo(message.promptType || 'default');
              const IconComponent = promptInfo.icon;
              
              return (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'} mb-6 animate-fade-in-up`}
                >
                  <div
                    className={`flex items-start space-x-4 max-w-3xl group ${
                      message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                    }`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-all duration-200 ${
                        message.role === 'user'
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 group-hover:shadow-blue-500/25'
                          : `bg-gradient-to-r ${promptInfo.color} group-hover:shadow-lg`
                      }`}
                    >
                      {message.role === 'user' ? (
                        <User className="w-5 h-5 text-white group-hover:animate-pulse" />
                      ) : (
                        <IconComponent className="w-5 h-5 text-white group-hover:animate-pulse" />
                      )}
                    </div>

                    {/* Message Content */}
                    <div
                      className={`px-6 py-4 rounded-2xl shadow-lg group-hover:shadow-xl transition-all duration-200 group-hover:scale-[1.02] ${
                        message.role === 'user'
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white group-hover:from-blue-600 group-hover:to-purple-700'
                          : message.content.includes('Connection Error')
                          ? (
                              settings.theme === 'dark'
                                ? 'bg-red-900/20 text-red-200 border border-red-800 group-hover:bg-red-900/30'
                                : 'bg-red-50 text-red-800 border border-red-200 group-hover:bg-red-100'
                            )
                          : message.content.includes('free limit')
                          ? (
                              settings.theme === 'dark'
                                ? 'bg-yellow-900/20 text-yellow-200 border border-yellow-800 group-hover:bg-yellow-900/30'
                                : 'bg-yellow-50 text-yellow-800 border border-yellow-200 group-hover:bg-yellow-100'
                            )
                          : (
                              settings.theme === 'dark'
                                ? 'bg-gray-800 text-gray-100 border border-gray-700 group-hover:bg-gray-700'
                                : 'bg-white text-gray-900 border border-gray-200 group-hover:bg-gray-50'
                            )
                      }`}
                    >
                      <div className="whitespace-pre-wrap text-sm leading-relaxed">
                        {message.content}
                      </div>
                      <div
                        className={`text-xs mt-3 ${
                          message.role === 'user' ? 'text-blue-100' : 'text-gray-500 dark:text-gray-400'
                        }`}
                      >
                        {message.timestamp.toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Typing Indicator */}
            {isLoading && (
              <div className="flex justify-start mb-6 animate-fade-in-up">
                <div className="flex items-start space-x-4 max-w-3xl">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                    <Brain className="w-5 h-5 text-white animate-pulse" />
                  </div>
                  <div className={`px-6 py-4 rounded-2xl shadow-lg border ${settings.theme === 'dark' ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
                    <div className="flex items-center space-x-1">
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    </div>
                    <p className={`text-xs mt-2 ${settings.theme === 'dark' ? 'text-gray-400' : 'text-gray-500'}`}>NexusAI is thinking...</p>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input */}
        <div className={`${settings.theme === 'dark' ? 'bg-gray-800' : 'bg-white'} border-t ${settings.theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} px-6 py-6`}>
          <div className="max-w-4xl mx-auto">
            {/* File Preview */}
            {showFilePreview && attachedFiles.length > 0 && (
              <div className={`mb-4 p-4 rounded-xl border ${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600' : 'bg-gray-50 border-gray-200'}`}>
                <div className="flex items-center justify-between mb-3">
                  <h4 className={`text-sm font-medium ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Attached Files</h4>
                  <button
                    onClick={() => {
                      setAttachedFiles([]);
                      setShowFilePreview(false);
                    }}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {attachedFiles.map((file, index) => {
                    const IconComponent = getFileIcon(file);
                    return (
                      <div
                        key={index}
                        className="flex items-center space-x-2 px-3 py-2 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 shadow-sm"
                      >
                        <IconComponent className="w-4 h-4 text-blue-500" />
                        <span className="text-sm text-gray-700 dark:text-gray-300 truncate max-w-32">
                          {file.name}
                        </span>
                        <button
                          onClick={() => removeFile(index)}
                          className="text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div 
              className={`flex items-end space-x-4 p-4 rounded-2xl border-2 border-dashed transition-all duration-200 ${
                isDragOver 
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                  : 'border-transparent'
              }`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="flex-1 relative group">
                <textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask me anything... (Press Enter to send, Shift+Enter for new line)"
                  className={`w-full px-6 py-4 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-lg transition-all duration-200 group-hover:shadow-xl focus:shadow-xl ${settings.theme === 'dark' ? 'bg-gray-700 border border-gray-600 text-gray-100 placeholder-gray-400' : 'bg-gray-50 border border-gray-200 text-gray-900 placeholder-gray-500'}`}
                  rows={1}
                  style={{ minHeight: '56px', maxHeight: '120px' }}
                  disabled={isLoading}
                />
                <div className="absolute right-4 top-4">
                  <Sparkles className={`w-5 h-5 text-blue-500 transition-all duration-200 ${isLoading ? 'animate-spin' : 'animate-pulse'}`} />
                </div>
                {isLoading && (
                  <div className="absolute right-12 top-4">
                    <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                )}
              </div>
              
              {/* Action Buttons */}
              <div className="flex items-center space-x-2">
                {/* File Attachment Button */}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-3 text-gray-500 hover:text-blue-500 transition-all duration-200 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-xl hover:scale-105"
                  title="Attach files"
                >
                  <Paperclip className="w-5 h-5" />
                </button>
                
                {/* Voice Recording Button */}
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`p-3 transition-all duration-200 rounded-xl hover:scale-105 ${
                    isRecording 
                      ? 'text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 animate-pulse' 
                      : 'text-gray-500 hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20'
                  }`}
                  title={isRecording ? "Stop recording" : "Start voice recording"}
                >
                  {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                
                {/* Send Button */}
                <button
                  onClick={sendMessage}
                  disabled={(!inputMessage.trim() && attachedFiles.length === 0) || isLoading}
                  className="group px-6 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95 disabled:transform-none disabled:hover:scale-100"
                >
                  <Send className={`w-6 h-6 transition-transform duration-200 ${isLoading ? 'animate-pulse' : 'group-hover:translate-x-0.5'}`} />
                </button>
              </div>
            </div>
            
            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={(e) => handleFileSelect(e.target.files)}
              className="hidden"
              accept="image/*,text/*,.pdf,.doc,.docx"
            />
            
            {/* Quick Actions */}
            {!inputMessage.trim() && (
              <div className="mt-4 flex flex-wrap gap-2 justify-center">
                {promptTypes.slice(0, 4).map((type, index) => {
                  const IconComponent = type.icon;
                  return (
                    <button
                      key={type.id}
                      onClick={() => setInputMessage(type.example)}
                      className={`group flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-200 hover:scale-105 hover:shadow-md text-sm animate-fade-in-up ${
                        settings.theme === 'dark' 
                          ? 'bg-gray-700 text-gray-300 hover:from-blue-900/20 hover:to-purple-900/20' 
                          : 'bg-gray-100 text-gray-700 hover:from-blue-50 hover:to-purple-50'
                      } hover:bg-gradient-to-r`}
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <IconComponent className={`w-4 h-4 group-hover:animate-pulse transition-colors duration-200 ${settings.theme === 'dark' ? 'group-hover:text-blue-400' : 'group-hover:text-blue-600'}`} />
                      <span className={`transition-colors duration-200 ${settings.theme === 'dark' ? 'group-hover:text-blue-400' : 'group-hover:text-blue-600'}`}>{type.name}</span>
                    </button>
                  );
                })}
        </div>
            )}
          </div>
        </div>
      </div>

      {/* Auth Modal (Login / Signup) */}
      {showLogin && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 w-full max-w-md mx-4 border border-gray-200 dark:border-gray-700 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                  {isSignup ? 'Create your account' : '🎯 Unlock Unlimited Access'}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  {isSignup ? 'Sign up to continue chatting without limits' : 'Sign up or login to continue chatting'}
                </p>
              </div>
              <button
                onClick={() => setShowLogin(false)}
                className="w-8 h-8 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg flex items-center justify-center transition-colors hover:scale-110"
              >
                <X className="w-5 h-5 text-gray-600 dark:text-gray-300" />
              </button>
            </div>
            
            <div className="space-y-6">
              {isSignup ? (
                <>
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Username</label>
                      <input type="text" value={signupData.username} onChange={(e)=>setSignupData(prev=>({...prev, username:e.target.value}))} className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400" placeholder="Choose a username" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Email</label>
                      <input type="email" value={signupData.email} onChange={(e)=>setSignupData(prev=>({...prev, email:e.target.value}))} className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400" placeholder="you@example.com" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">First name</label>
                        <input type="text" value={signupData.first_name} onChange={(e)=>setSignupData(prev=>({...prev, first_name:e.target.value}))} className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400" placeholder="First name" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Last name</label>
                        <input type="text" value={signupData.last_name} onChange={(e)=>setSignupData(prev=>({...prev, last_name:e.target.value}))} className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400" placeholder="Last name" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Password</label>
                      <input type="password" value={signupData.password} onChange={(e)=>setSignupData(prev=>({...prev, password:e.target.value}))} className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400" placeholder="Create a password" />
                    </div>
                  </div>
                  <div className="flex space-x-4 pt-4">
                    <button onClick={handleSignup} className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-6 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95">Create account</button>
                    <button onClick={()=>setIsSignup(false)} className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-3 px-6 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all duration-200 border border-gray-200 dark:border-gray-600 hover:scale-105 active:scale-95">Back to login</button>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Username</label>
                    <input type="text" value={loginCredentials.username} onChange={(e) => setLoginCredentials(prev => ({ ...prev, username: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400" placeholder="Enter username" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Password</label>
                    <input type="password" value={loginCredentials.password} onChange={(e) => setLoginCredentials(prev => ({ ...prev, password: e.target.value }))} className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400" placeholder="Enter password" />
                  </div>
                  <div className="space-y-4 pt-4">
                    <div className="flex space-x-4">
                      <button onClick={handleLogin} className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-6 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105 active:scale-95">Login</button>
                      <button onClick={() => setShowLogin(false)} className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-3 px-6 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all duration-200 border border-gray-200 dark:border-gray-600 hover:scale-105 active:scale-95">Cancel</button>
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Don&apos;t have an account? 
                        <button onClick={() => setIsSignup(true)} className="ml-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 font-medium">Sign up here</button>
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      {!sidebarOpen && (
        <button
          onClick={createNewSession}
          className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-110 active:scale-95 z-40 flex items-center justify-center group"
        >
          <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-200" />
        </button>
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30 flex items-center justify-center">
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-2xl flex items-center space-x-4">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <span className="text-gray-700 dark:text-gray-300 font-medium">AI is thinking...</span>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
          <div 
            key={`settings-modal-${settings.theme}`}
            className={`${settings.theme === 'dark' ? 'bg-gray-800' : 'bg-white'} rounded-3xl p-8 w-full max-w-2xl mx-4 border ${settings.theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} shadow-2xl animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto`}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className={`text-2xl font-bold ${settings.theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  ⚙️ User Settings
                </h2>
                <p className={`text-sm mt-1 ${settings.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                  Manage your account and preferences
                </p>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className={`w-8 h-8 ${settings.theme === 'dark' ? 'bg-gray-700 hover:bg-gray-600' : 'bg-gray-100 hover:bg-gray-200'} rounded-lg flex items-center justify-center transition-colors hover:scale-110`}
              >
                <X className={`w-5 h-5 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-600'}`} />
              </button>
            </div>
            
            <div className="space-y-8">
              {/* Profile Section */}
              <div className="space-y-4">
                <h3 className={`text-lg font-semibold flex items-center space-x-2 ${settings.theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  <User className="w-5 h-5" />
                  <span>Profile Information</span>
                  {profileLoading && (
                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                  )}
                </h3>
                
                {isLoggedIn ? (
                  <div className={`p-4 rounded-xl ${settings.theme === 'dark' ? 'bg-green-900/20 border border-green-700' : 'bg-green-50 border border-green-200'}`}>
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className={`text-sm font-medium ${settings.theme === 'dark' ? 'text-green-300' : 'text-green-700'}`}>Account Status: Active</span>
                    </div>
                    <p className={`text-xs ${settings.theme === 'dark' ? 'text-green-400' : 'text-green-600'}`}>
                      Your profile data is loaded from your registration. You can update any information below.
                    </p>
                  </div>
                ) : (
                  <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-xl">
                    <div className="flex items-center space-x-2 mb-2">
                      <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                      <span className="text-sm font-medium text-yellow-700 dark:text-yellow-300">Not Logged In</span>
                    </div>
                    <p className="text-xs text-yellow-600 dark:text-yellow-400">
                      Please log in to view and edit your profile information.
                    </p>
                  </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Username</label>
                    <input 
                      type="text" 
                      value={profileData.username} 
                      onChange={(e) => setProfileData(prev => ({...prev, username: e.target.value}))}
                      disabled={!isLoggedIn || profileLoading}
                      className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        !isLoggedIn || profileLoading 
                          ? `${settings.theme === 'dark' ? 'bg-gray-800 border-gray-600 text-gray-100' : 'bg-gray-100 border-gray-300 text-gray-900'} cursor-not-allowed opacity-60`
                          : `${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'}`
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Email</label>
                    <input 
                      type="email" 
                      value={profileData.email} 
                      onChange={(e) => setProfileData(prev => ({...prev, email: e.target.value}))}
                      disabled={!isLoggedIn || profileLoading}
                      className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        !isLoggedIn || profileLoading 
                          ? `${settings.theme === 'dark' ? 'bg-gray-800 border-gray-600 text-gray-100' : 'bg-gray-100 border-gray-300 text-gray-900'} cursor-not-allowed opacity-60`
                          : `${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'}`
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>First Name</label>
                    <input 
                      type="text" 
                      value={profileData.first_name} 
                      onChange={(e) => setProfileData(prev => ({...prev, first_name: e.target.value}))}
                      disabled={!isLoggedIn || profileLoading}
                      className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        !isLoggedIn || profileLoading 
                          ? `${settings.theme === 'dark' ? 'bg-gray-800 border-gray-600 text-gray-100' : 'bg-gray-100 border-gray-300 text-gray-900'} cursor-not-allowed opacity-60`
                          : `${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'}`
                      }`}
                    />
                  </div>
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Last Name</label>
                    <input 
                      type="text" 
                      value={profileData.last_name} 
                      onChange={(e) => setProfileData(prev => ({...prev, last_name: e.target.value}))}
                      disabled={!isLoggedIn || profileLoading}
                      className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        !isLoggedIn || profileLoading 
                          ? `${settings.theme === 'dark' ? 'bg-gray-800 border-gray-600 text-gray-100' : 'bg-gray-100 border-gray-300 text-gray-900'} cursor-not-allowed opacity-60`
                          : `${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'}`
                      }`}
                    />
                  </div>
                </div>
                
                <div>
                  <label className={`block text-sm font-medium mb-2 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Bio</label>
                  <textarea 
                    value={profileData.bio} 
                    onChange={(e) => setProfileData(prev => ({...prev, bio: e.target.value}))}
                    rows={3}
                    placeholder="Tell us about yourself..."
                    disabled={!isLoggedIn || profileLoading}
                    className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
                      !isLoggedIn || profileLoading 
                        ? `${settings.theme === 'dark' ? 'bg-gray-800 border-gray-600 text-gray-100' : 'bg-gray-100 border-gray-300 text-gray-900'} cursor-not-allowed opacity-60`
                        : `${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'}`
                    }`}
                  />
                </div>
                
                <button
                  onClick={updateProfile}
                  disabled={!isLoggedIn || profileLoading}
                  className={`flex items-center space-x-2 px-6 py-3 rounded-xl transition-all duration-200 shadow-lg transform ${
                    !isLoggedIn || profileLoading
                      ? 'bg-gray-400 text-gray-200 cursor-not-allowed opacity-60'
                      : 'bg-gradient-to-r from-blue-500 to-purple-600 text-white hover:from-blue-600 hover:to-purple-700 hover:shadow-xl hover:scale-105'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  <span>{profileLoading ? 'Loading...' : 'Update Profile'}</span>
                </button>
              </div>

              {/* Password Section */}
              <div className={`space-y-4 border-t ${settings.theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} pt-6`}>
                <h3 className={`text-lg font-semibold flex items-center space-x-2 ${settings.theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  <Eye className="w-5 h-5" />
                  <span>Change Password</span>
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Current Password</label>
                    <div className="relative">
                      <input 
                        type={showPassword ? "text" : "password"} 
                        value={passwordData.currentPassword} 
                        onChange={(e) => setPasswordData(prev => ({...prev, currentPassword: e.target.value}))}
                        className={`w-full px-4 py-3 pr-12 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 ${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={`absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 ${settings.theme === 'dark' ? 'hover:text-gray-300' : 'hover:text-gray-700'}`}
                      >
                        {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>New Password</label>
                    <input 
                      type="password" 
                      value={passwordData.newPassword} 
                      onChange={(e) => setPasswordData(prev => ({...prev, newPassword: e.target.value}))}
                      className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 ${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                    />
                  </div>
                  
                  <div>
                    <label className={`block text-sm font-medium mb-2 ${settings.theme === 'dark' ? 'text-gray-300' : 'text-gray-700'}`}>Confirm New Password</label>
                    <input 
                      type="password" 
                      value={passwordData.confirmPassword} 
                      onChange={(e) => setPasswordData(prev => ({...prev, confirmPassword: e.target.value}))}
                      className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 ${settings.theme === 'dark' ? 'bg-gray-700 border-gray-600 text-gray-100' : 'bg-gray-50 border-gray-200 text-gray-900'}`}
                    />
                  </div>
                  
                  <button
                    onClick={changePassword}
                    className="flex items-center space-x-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <Save className="w-4 h-4" />
                    <span>Change Password</span>
                  </button>
                </div>
              </div>

              {/* Preferences Section */}
              <div className="space-y-4 border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className={`text-lg font-semibold flex items-center space-x-2 ${settings.theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>
                  <Settings className="w-5 h-5" />
                  <span>Preferences</span>
                </h3>
                
                <div className="space-y-4">
                  <div className={`flex items-center justify-between p-4 rounded-xl ${settings.theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="flex items-center space-x-3">
                      {settings.theme === 'dark' ? <Moon className="w-5 h-5 text-blue-500" /> : <Sun className="w-5 h-5 text-yellow-500" />}
                      <div>
                        <p className={`font-medium ${settings.theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>Theme</p>
                        <p className={`text-sm ${settings.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Choose your preferred theme</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSettings(prev => ({...prev, theme: prev.theme === 'light' ? 'dark' : 'light'}))}
                      className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                        settings.theme === 'dark' 
                          ? 'bg-blue-500 text-white' 
                          : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {settings.theme === 'dark' ? 'Dark' : 'Light'}
                    </button>
                  </div>
                  
                  <div className={`flex items-center justify-between p-4 rounded-xl ${settings.theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="flex items-center space-x-3">
                      {settings.soundEnabled ? <Volume2 className="w-5 h-5 text-green-500" /> : <VolumeX className="w-5 h-5 text-gray-500" />}
                      <div>
                        <p className={`font-medium ${settings.theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>Sound Effects</p>
                        <p className={`text-sm ${settings.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Enable notification sounds</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSettings(prev => ({...prev, soundEnabled: !prev.soundEnabled}))}
                      className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                        settings.soundEnabled 
                          ? 'bg-green-500 text-white' 
                          : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {settings.soundEnabled ? 'On' : 'Off'}
                    </button>
                  </div>
                  
                  <div className={`flex items-center justify-between p-4 rounded-xl ${settings.theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'}`}>
                    <div className="flex items-center space-x-3">
                      <Save className="w-5 h-5 text-blue-500" />
                      <div>
                        <p className={`font-medium ${settings.theme === 'dark' ? 'text-gray-100' : 'text-gray-900'}`}>Auto Save</p>
                        <p className={`text-sm ${settings.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>Automatically save chat sessions</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSettings(prev => ({...prev, autoSave: !prev.autoSave}))}
                      className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                        settings.autoSave 
                          ? 'bg-blue-500 text-white' 
                          : 'bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      {settings.autoSave ? 'On' : 'Off'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}