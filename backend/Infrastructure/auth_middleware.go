package infrastructure

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
)

// CORSMiddleware handles Cross-Origin Resource Sharing
func CORSMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Reflect allowed origin for credentialed requests
		origin := r.Header.Get("Origin")
		if origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Vary", "Origin")
		} else {
			w.Header().Set("Access-Control-Allow-Origin", "*")
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.Header().Set("Access-Control-Allow-Credentials", "true")

		// Handle preflight requests
		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

// JWT secret key - in production, this should be loaded from environment variables
var jwtSecret = []byte("your-secret-key-change-this-in-production")

// Anonymous message limit
const AnonymousMessageLimit = 4

// Claims represents the JWT claims
type Claims struct {
	UserID string `json:"user_id"`
	jwt.RegisteredClaims
}

// SessionInfo represents session information
type SessionInfo struct {
	SessionID    string `json:"session_id"`
	UserID       string `json:"user_id,omitempty"`
	IsAnonymous  bool   `json:"is_anonymous"`
	MessageCount int    `json:"message_count"`
}

// generateSessionID creates a random session ID
func generateSessionID() string {
	bytes := make([]byte, 16)
	rand.Read(bytes)
	return hex.EncodeToString(bytes)
}

// SessionMiddleware handles both authenticated and anonymous sessions
func SessionMiddleware(db *mongo.Database) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			var sessionInfo SessionInfo

			// Check for Authorization header
			authHeader := r.Header.Get("Authorization")
			if authHeader != "" && strings.HasPrefix(authHeader, "Bearer ") {
				// Authenticated user
				tokenString := strings.TrimPrefix(authHeader, "Bearer ")
				claims := &Claims{}
				token, err := jwt.ParseWithClaims(tokenString, claims, func(token *jwt.Token) (interface{}, error) {
					if _, ok := token.Method.(*jwt.SigningMethodHMAC); !ok {
						return nil, fmt.Errorf("unexpected signing method: %v", token.Header["alg"])
					}
					return jwtSecret, nil
				})

				if err == nil && token.Valid {
					// For authenticated users, use a consistent session ID based on user ID
					sessionInfo = SessionInfo{
						SessionID:    "user_" + claims.UserID, // Consistent session for authenticated users
						UserID:       claims.UserID,
						IsAnonymous:  false,
						MessageCount: 0, // Authenticated users have no limit
					}

					// Add user ID to context for authenticated routes
					ctx := context.WithValue(r.Context(), "user_id", claims.UserID)
					r = r.WithContext(ctx)
				}
			}

			// If no valid auth token, create anonymous session
			if sessionInfo.UserID == "" {
				// Check for existing session cookie
				sessionCookie, err := r.Cookie("session_id")
				if err != nil || sessionCookie.Value == "" {
					// Generate new session ID
					sessionInfo.SessionID = generateSessionID()
				} else {
					sessionInfo.SessionID = sessionCookie.Value
				}

				sessionInfo.IsAnonymous = true

				// Count existing messages for this session
				count, err := getSessionMessageCount(db, sessionInfo.SessionID)
				if err == nil {
					sessionInfo.MessageCount = count
				}

				// Set session cookie
				http.SetCookie(w, &http.Cookie{
					Name:     "session_id",
					Value:    sessionInfo.SessionID,
					Path:     "/",
					MaxAge:   86400, // 24 hours
					HttpOnly: true,
					Secure:   false, // Set to true in production with HTTPS
					SameSite: http.SameSiteLaxMode,
				})
			}

			// Add session info to context
			ctx := context.WithValue(r.Context(), "session_info", sessionInfo)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// getSessionMessageCount counts messages for a session
func getSessionMessageCount(db *mongo.Database, sessionID string) (int, error) {
	coll := db.Collection("chats")
	count, err := coll.CountDocuments(context.Background(), bson.M{"session_id": sessionID})
	return int(count), err
}

// GenerateToken creates a new JWT token for a user
func GenerateToken(userID string) (string, error) {
	claims := &Claims{
		UserID: userID,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(24 * time.Hour)), // Token expires in 24 hours
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			NotBefore: jwt.NewNumericDate(time.Now()),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString(jwtSecret)
}

// LoginRequest represents the login request structure
type LoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

// LoginResponse represents the login response structure
type LoginResponse struct {
	Token  string `json:"token"`
	UserID string `json:"user_id"`
}

// SimpleAuthHandler handles login requests (you should implement proper user validation)
func SimpleAuthHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	var loginReq LoginRequest
	if err := json.NewDecoder(r.Body).Decode(&loginReq); err != nil {
		http.Error(w, "Invalid request body", http.StatusBadRequest)
		return
	}

	// Simple validation - in production, you should validate against a database
	if loginReq.Username == "" || loginReq.Password == "" {
		http.Error(w, "Username and password are required", http.StatusBadRequest)
		return
	}

	// For demo purposes, accept any non-empty username/password
	// In production, validate against your user database
	userID := loginReq.Username // You might want to get actual user ID from database

	token, err := GenerateToken(userID)
	if err != nil {
		http.Error(w, "Failed to generate token", http.StatusInternalServerError)
		return
	}

	response := LoginResponse{
		Token:  token,
		UserID: userID,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}
