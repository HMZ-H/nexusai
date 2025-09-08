package usecases

import (
	"context"
	domain "nextStepAi/Domain"
	infrastructure "nextStepAi/Infrastructure"
	repositories "nextStepAi/Repositories"

	"github.com/sashabaranov/go-openai"
)

type ChatUsecase struct {
	chatRepo      repositories.ChatRepository
	openaiService *infrastructure.OpenAIService
	promptManager *infrastructure.PromptManager
}

func NewChatUsecase(repo repositories.ChatRepository, openaiService *infrastructure.OpenAIService) *ChatUsecase {
	return &ChatUsecase{
		chatRepo:      repo,
		openaiService: openaiService,
		promptManager: infrastructure.NewPromptManager(),
	}
}

func (u *ChatUsecase) HandleMessage(ctx context.Context, userID, sessionID, content string) (string, error) {
	// Save user message
	userMsg := domain.ChatMessage{
		UserID:    userID,
		SessionID: sessionID,
		Role:      "user",
		Content:   content,
	}
	if err := u.chatRepo.SaveMessage(ctx, userMsg); err != nil {
		return "", err
	}

	// Fetch history
	historyMsgs, _ := u.chatRepo.GetHistory(ctx, userID)

	// Convert to OpenAI format
	var messages []openai.ChatCompletionMessage
	for _, h := range historyMsgs {
		messages = append(messages, openai.ChatCompletionMessage{
			Role:    h.Role,
			Content: h.Content,
		})
	}

	// Include the current user message
	messages = append(messages, openai.ChatCompletionMessage{
		Role:    openai.ChatMessageRoleUser,
		Content: content,
	})

	// Detect context and get appropriate system prompt
	context := u.promptManager.DetectContext(content)
	isAnonymous := userID == ""
	systemPrompt := u.promptManager.GetSystemPrompt(context, userID, isAnonymous)

	// Get AI response from OpenAI with system prompt
	aiResp, err := u.openaiService.GetAIResponseWithSystemPrompt(ctx, systemPrompt, messages)
	if err != nil {
		return "", err
	}

	// Save assistant message
	aiMsg := domain.ChatMessage{
		UserID:    userID,
		SessionID: sessionID,
		Role:      "assistant",
		Content:   aiResp,
	}
	_ = u.chatRepo.SaveMessage(ctx, aiMsg)

	return aiResp, nil
}

// GetPromptManager returns the prompt manager instance
func (u *ChatUsecase) GetPromptManager() *infrastructure.PromptManager {
	return u.promptManager
}

// GetSessionMessageCount returns the number of messages for a given session ID
func (u *ChatUsecase) GetSessionMessageCount(ctx context.Context, sessionID string) (int, error) {
	return u.chatRepo.CountMessagesBySession(ctx, sessionID)
}
