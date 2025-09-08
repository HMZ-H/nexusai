package routers

import (
	"net/http"
	"nextStepAi/Delivery/controllers"
	infrastructure "nextStepAi/Infrastructure"

	"go.mongodb.org/mongo-driver/mongo"
)

func NewRouter(chatController *controllers.ChatController, userController *controllers.UserController, db *mongo.Database) http.Handler {
	mux := http.NewServeMux()

	// Public routes (no authentication required)
	mux.HandleFunc("/signup", userController.SignupHandler)
	mux.HandleFunc("/login", userController.LoginHandler)
	mux.HandleFunc("/prompts", chatController.GetPromptsHandler)

	// Apply session middleware to all routes (handles both anonymous and authenticated users)
	sessionHandler := infrastructure.SessionMiddleware(db)

	// Chat endpoint - accessible to both anonymous and authenticated users
	mux.HandleFunc("/chat", func(w http.ResponseWriter, r *http.Request) {
		sessionHandler(http.HandlerFunc(chatController.ChatHandler)).ServeHTTP(w, r)
	})

	// Protected routes (require authentication)
	mux.HandleFunc("/profile", func(w http.ResponseWriter, r *http.Request) {
		sessionHandler(http.HandlerFunc(userController.GetProfileHandler)).ServeHTTP(w, r)
	})
	mux.HandleFunc("/profile/update", func(w http.ResponseWriter, r *http.Request) {
		sessionHandler(http.HandlerFunc(userController.UpdateProfileHandler)).ServeHTTP(w, r)
	})
	mux.HandleFunc("/profile/change-password", func(w http.ResponseWriter, r *http.Request) {
		sessionHandler(http.HandlerFunc(userController.ChangePasswordHandler)).ServeHTTP(w, r)
	})

	// Apply CORS middleware to the entire router
	return infrastructure.CORSMiddleware(mux)
}
