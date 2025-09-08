package controllers

import (
	"context"
	"encoding/json"
	"net/http"
	infrastructure "nextStepAi/Infrastructure"
	usecases "nextStepAi/Usecases"
)

type ChatController struct {
	chatUsecase *usecases.ChatUsecase
}

func NewChatController(cu *usecases.ChatUsecase) *ChatController {
	return &ChatController{chatUsecase: cu}
}

func (cc *ChatController) ChatHandler(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Message string `json:"message"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	// Get session info from context (set by session middleware)
	sessionInfo, ok := r.Context().Value("session_info").(infrastructure.SessionInfo)
	if !ok {
		http.Error(w, "Session information not found", http.StatusInternalServerError)
		return
	}

	// For anonymous users, check message limit BEFORE processing
	if sessionInfo.IsAnonymous {
		// Get current message count for this session
		currentCount, err := cc.chatUsecase.GetSessionMessageCount(context.Background(), sessionInfo.SessionID)
		if err != nil {
			http.Error(w, "Failed to check message count", http.StatusInternalServerError)
			return
		}

		// Check if user has reached the limit
		if currentCount >= infrastructure.AnonymousMessageLimit {
			w.Header().Set("Content-Type", "application/json")
			// Use 403 to clearly indicate app-level free limit exceeded
			w.WriteHeader(http.StatusForbidden)
			json.NewEncoder(w).Encode(map[string]interface{}{
				"error":              "FREE_LIMIT_EXCEEDED",
				"message":            "You've reached the free limit. Please register to continue.",
				"limit_reached":      true,
				"messages_remaining": 0,
				"code":               "FREE_LIMIT_EXCEEDED",
			})
			return
		}
	}

	// Determine user ID and session ID for storage
	var userID string
	if !sessionInfo.IsAnonymous {
		userID = sessionInfo.UserID
	}

	resp, err := cc.chatUsecase.HandleMessage(context.Background(), userID, sessionInfo.SessionID, req.Message)
	if err != nil {
		http.Error(w, err.Error(), 500)
		return
	}

	response := map[string]interface{}{
		"reply":        resp,
		"session_id":   sessionInfo.SessionID,
		"is_anonymous": sessionInfo.IsAnonymous,
	}

	// Add message count info for anonymous users
	if sessionInfo.IsAnonymous {
		// Get updated message count after processing
		updatedCount, _ := cc.chatUsecase.GetSessionMessageCount(context.Background(), sessionInfo.SessionID)
		response["messages_remaining"] = infrastructure.AnonymousMessageLimit - updatedCount
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(response)
}

// GetPromptsHandler returns available prompt templates
func (cc *ChatController) GetPromptsHandler(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	// Get all available prompts
	prompts := cc.chatUsecase.GetPromptManager().GetAllPrompts()

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"prompts": prompts,
	})
}
