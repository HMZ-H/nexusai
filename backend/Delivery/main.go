package main

import (
	"log"
	"net/http"
	"nextStepAi/Delivery/controllers"
	"nextStepAi/Delivery/routers"
	infrastructure "nextStepAi/Infrastructure"
	repositories "nextStepAi/Repositories"
	usecases "nextStepAi/Usecases"
	"os"

	"github.com/joho/godotenv"
)

func main() {
	// Load environment variables
	err := godotenv.Load()
	if err != nil {
		log.Println("Warning: .env file not found, using system environment variables")
	}

	// Get MongoDB URI from environment
	mongoURI := os.Getenv("MONGODB_URI")
	if mongoURI == "" {
		mongoURI = "mongodb://localhost:27017"
		log.Println("Using default MongoDB URI")
	}

	// Get MongoDB database name from environment
	mongoDBName := os.Getenv("MONGODB_DBNAME")
	if mongoDBName == "" {
		mongoDBName = "nextstep_ai"
	}

	// Setup DB + AI
	db := infrastructure.ConnectDB(mongoURI, mongoDBName)
	chatRepo := repositories.NewChatRepository(db)
	userRepo := repositories.NewUserRepository(db)
	aiService := infrastructure.NewOpenAIService()
	chatUsecase := usecases.NewChatUsecase(chatRepo, aiService)
	userUsecase := usecases.NewUserUsecase(userRepo)
	chatController := controllers.NewChatController(chatUsecase)
	userController := controllers.NewUserController(userUsecase)

	// Router
	router := routers.NewRouter(chatController, userController, db)

	// Get port from environment
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Printf("🚀 NextStep AI running on :%s", port)
	// Avoid logging full URI with credentials
	log.Printf("📊 MongoDB connected to database: %s", mongoDBName)
	log.Printf("🤖 OpenAI API: %s", os.Getenv("OPENAI_API_KEY")[:10]+"...")
	log.Fatal(http.ListenAndServe(":"+port, router))
}
