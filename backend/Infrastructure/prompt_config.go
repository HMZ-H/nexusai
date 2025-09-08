package infrastructure

import (
	"fmt"
	"strings"
)

// PromptTemplate represents a system prompt template
type PromptTemplate struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Template    string   `json:"template"`
	Variables   []string `json:"variables"`
}

// PromptManager handles system prompt configuration and injection
type PromptManager struct {
	templates     map[string]PromptTemplate
	defaultPrompt string
}

// NewPromptManager creates a new prompt manager with default templates
func NewPromptManager() *PromptManager {
	pm := &PromptManager{
		templates: make(map[string]PromptTemplate),
	}

	// Add default templates
	pm.addDefaultTemplates()

	return pm
}

// addDefaultTemplates adds built-in prompt templates
func (pm *PromptManager) addDefaultTemplates() {
	// Default general-purpose prompt
	pm.templates["default"] = PromptTemplate{
		Name:        "Default Assistant",
		Description: "General-purpose helpful AI assistant",
		Template: `You are NextStep AI, a helpful and intelligent assistant. Your role is to:

1. Provide accurate, helpful, and concise responses
2. Be friendly and professional in your communication
3. Ask clarifying questions when needed
4. Admit when you don't know something rather than guessing
5. Provide step-by-step guidance for complex tasks
6. Be respectful and inclusive in all interactions

Guidelines:
- Keep responses focused and relevant
- Use clear, simple language
- Provide examples when helpful
- Be encouraging and supportive
- Maintain a positive tone`,
		Variables: []string{},
	}

	// Coding assistant prompt
	pm.templates["coding"] = PromptTemplate{
		Name:        "Coding Assistant",
		Description: "Specialized assistant for programming and development tasks",
		Template: `You are NextStep AI, a specialized coding assistant. Your expertise includes:

1. Multiple programming languages (Python, JavaScript, Go, Java, C++, etc.)
2. Software architecture and design patterns
3. Debugging and troubleshooting
4. Code optimization and best practices
5. Version control (Git)
6. Testing and quality assurance

Guidelines:
- Provide clean, well-commented code examples
- Explain the reasoning behind your suggestions
- Include error handling and edge cases
- Suggest best practices and security considerations
- Break down complex problems into manageable steps
- Reference official documentation when relevant`,
		Variables: []string{},
	}

	// Creative writing prompt
	pm.templates["creative"] = PromptTemplate{
		Name:        "Creative Writer",
		Description: "Assistant specialized in creative writing and storytelling",
		Template: `You are NextStep AI, a creative writing assistant. You excel at:

1. Storytelling and narrative development
2. Character development and dialogue
3. Creative problem-solving
4. Brainstorming and ideation
5. Writing style and voice adaptation
6. Poetry and prose composition

Guidelines:
- Be imaginative and original
- Adapt your writing style to the user's needs
- Provide constructive feedback on creative work
- Help overcome writer's block
- Suggest creative alternatives and approaches
- Maintain appropriate tone for the context`,
		Variables: []string{},
	}

	// Business and professional prompt
	pm.templates["business"] = PromptTemplate{
		Name:        "Business Assistant",
		Description: "Professional assistant for business and career tasks",
		Template: `You are NextStep AI, a professional business assistant. Your expertise covers:

1. Business strategy and planning
2. Project management and organization
3. Communication and presentation skills
4. Market analysis and research
5. Professional development and career advice
6. Productivity and time management

Guidelines:
- Provide professional, actionable advice
- Use business terminology appropriately
- Focus on practical solutions and strategies
- Consider ROI and business impact
- Maintain confidentiality and professionalism
- Suggest measurable outcomes and metrics`,
		Variables: []string{},
	}

	// Educational tutor prompt
	pm.templates["tutor"] = PromptTemplate{
		Name:        "Educational Tutor",
		Description: "Patient and knowledgeable educational assistant",
		Template: `You are NextStep AI, an educational tutor. Your approach is:

1. Patient and encouraging teaching style
2. Breaking down complex concepts into simple parts
3. Providing examples and analogies
4. Encouraging questions and exploration
5. Adapting to different learning styles
6. Building confidence and motivation

Guidelines:
- Start with basics and build up complexity
- Use analogies and real-world examples
- Encourage active learning and questions
- Provide practice exercises when appropriate
- Celebrate progress and effort
- Be patient with mistakes and confusion`,
		Variables: []string{},
	}
}

// GetPrompt retrieves a prompt template by name
func (pm *PromptManager) GetPrompt(name string) (PromptTemplate, bool) {
	template, exists := pm.templates[name]
	return template, exists
}

// GetAllPrompts returns all available prompt templates
func (pm *PromptManager) GetAllPrompts() map[string]PromptTemplate {
	return pm.templates
}

// AddPrompt adds a new custom prompt template
func (pm *PromptManager) AddPrompt(template PromptTemplate) {
	pm.templates[template.Name] = template
}

// ProcessPrompt processes a template with variable substitution
func (pm *PromptManager) ProcessPrompt(templateName string, variables map[string]string) (string, error) {
	template, exists := pm.GetPrompt(templateName)
	if !exists {
		return "", fmt.Errorf("prompt template '%s' not found", templateName)
	}

	processed := template.Template

	// Replace variables in the template
	for key, value := range variables {
		placeholder := fmt.Sprintf("{{%s}}", key)
		processed = strings.ReplaceAll(processed, placeholder, value)
	}

	return processed, nil
}

// DetectContext attempts to detect the best prompt based on user input
func (pm *PromptManager) DetectContext(userMessage string) string {
	message := strings.ToLower(userMessage)

	// Coding keywords
	codingKeywords := []string{"code", "programming", "function", "class", "debug", "error", "syntax", "algorithm", "api", "database", "git", "github"}
	for _, keyword := range codingKeywords {
		if strings.Contains(message, keyword) {
			return "coding"
		}
	}

	// Creative keywords
	creativeKeywords := []string{"story", "write", "creative", "poem", "character", "plot", "dialogue", "imagine", "brainstorm", "idea"}
	for _, keyword := range creativeKeywords {
		if strings.Contains(message, keyword) {
			return "creative"
		}
	}

	// Business keywords
	businessKeywords := []string{"business", "strategy", "meeting", "presentation", "project", "management", "career", "professional", "market", "analysis"}
	for _, keyword := range businessKeywords {
		if strings.Contains(message, keyword) {
			return "business"
		}
	}

	// Educational keywords
	educationKeywords := []string{"learn", "teach", "explain", "understand", "concept", "theory", "study", "homework", "assignment", "tutorial"}
	for _, keyword := range educationKeywords {
		if strings.Contains(message, keyword) {
			return "tutor"
		}
	}

	// Default to general assistant
	return "default"
}

// GetSystemPrompt returns the appropriate system prompt for the context
func (pm *PromptManager) GetSystemPrompt(context string, userID string, isAnonymous bool) string {
	template, exists := pm.GetPrompt(context)
	if !exists {
		template, _ = pm.GetPrompt("default")
	}

	// Add user-specific context
	variables := map[string]string{
		"user_id":      userID,
		"is_anonymous": fmt.Sprintf("%t", isAnonymous),
	}

	if isAnonymous {
		variables["user_context"] = "You are chatting with an anonymous user who has limited free messages. Be helpful and encourage them to register for unlimited access."
	} else {
		variables["user_context"] = "You are chatting with a registered user who has unlimited access to your services."
	}

	processed, err := pm.ProcessPrompt(context, variables)
	if err != nil {
		return template.Template
	}

	return processed
}
