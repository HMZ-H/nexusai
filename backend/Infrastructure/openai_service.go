// package infrastructure

// import (
// 	"context"
// 	"os"

// 	"github.com/sashabaranov/go-openai"
// )

// type OpenAIService struct {
// 	Client *openai.Client
// }

// func NewOpenAIService() *OpenAIService {
// 	return &OpenAIService{
// 		Client: openai.NewClient(os.Getenv("OPENAI_API_KEY")),
// 	}
// }

// func (s *OpenAIService) GetAIResponse(ctx context.Context, history []openai.ChatCompletionMessage) (string, error) {
// 	resp, err := s.Client.CreateChatCompletion(ctx, openai.ChatCompletionRequest{
// 		Model:    openai.GPT4oMini, // you can switch to gpt-4o or gpt-3.5
// 		Messages: history,
// 	})
// 	if err != nil {
// 		return "", err
// 	}
// 	return resp.Choices[0].Message.Content, nil
// }

package infrastructure

import (
	"context"
	"os"

	"github.com/sashabaranov/go-openai"
)

type OpenAIService struct {
	Client *openai.Client
}

func NewOpenAIService() *OpenAIService {
	apiKey := os.Getenv("OPENAI_API_KEY")
	if apiKey == "" {
		panic("OPENAI_API_KEY environment variable is not set")
	}

	client := openai.NewClient(apiKey)

	return &OpenAIService{
		Client: client,
	}
}

// GetAIResponse sends chat history to OpenAI and returns the AI response
func (s *OpenAIService) GetAIResponse(ctx context.Context, messages []openai.ChatCompletionMessage) (string, error) {
	resp, err := s.Client.CreateChatCompletion(ctx, openai.ChatCompletionRequest{
		Model:    openai.GPT4oMini, // you can switch to gpt-4o or gpt-3.5-turbo
		Messages: messages,
	})
	if err != nil {
		return "", err
	}
	return resp.Choices[0].Message.Content, nil
}

// GetAIResponseWithSystemPrompt sends chat history with system prompt to OpenAI
func (s *OpenAIService) GetAIResponseWithSystemPrompt(ctx context.Context, systemPrompt string, messages []openai.ChatCompletionMessage) (string, error) {
	// Create messages array with system prompt first
	allMessages := make([]openai.ChatCompletionMessage, 0, len(messages)+1)

	// Add system prompt as the first message
	if systemPrompt != "" {
		allMessages = append(allMessages, openai.ChatCompletionMessage{
			Role:    openai.ChatMessageRoleSystem,
			Content: systemPrompt,
		})
	}

	// Add conversation history
	allMessages = append(allMessages, messages...)

	resp, err := s.Client.CreateChatCompletion(ctx, openai.ChatCompletionRequest{
		Model:    openai.GPT4oMini,
		Messages: allMessages,
	})
	if err != nil {
		return "", err
	}
	return resp.Choices[0].Message.Content, nil
}
