package usecases

import (
	"context"
	"errors"
	domain "nextStepAi/Domain"
	repositories "nextStepAi/Repositories"
	"strings"
)

type UserUsecase struct {
	userRepo *repositories.UserRepository
}

func NewUserUsecase(userRepo *repositories.UserRepository) *UserUsecase {
	return &UserUsecase{userRepo: userRepo}
}

// Signup creates a new user account
func (uu *UserUsecase) Signup(ctx context.Context, req *domain.SignupRequest) (*domain.UserProfile, error) {
	// Validate input
	if err := uu.validateSignupRequest(req); err != nil {
		return nil, err
	}

	// Create user
	user := &domain.User{
		Username:  strings.ToLower(strings.TrimSpace(req.Username)),
		Email:     strings.ToLower(strings.TrimSpace(req.Email)),
		Password:  req.Password,
		FirstName: strings.TrimSpace(req.FirstName),
		LastName:  strings.TrimSpace(req.LastName),
		Avatar:    "", // Default empty avatar
		Bio:       "", // Default empty bio
	}

	err := uu.userRepo.CreateUser(ctx, user)
	if err != nil {
		return nil, err
	}

	// Return user profile (without password)
	profile, err := uu.userRepo.GetUserProfile(ctx, user.ID)
	if err != nil {
		return nil, err
	}

	return profile, nil
}

// Login authenticates a user
func (uu *UserUsecase) Login(ctx context.Context, req *domain.LoginRequest) (*domain.UserProfile, error) {
	// Validate input
	if strings.TrimSpace(req.Username) == "" || strings.TrimSpace(req.Password) == "" {
		return nil, errors.New("username and password are required")
	}

	// Verify credentials
	user, err := uu.userRepo.VerifyPassword(ctx, strings.ToLower(strings.TrimSpace(req.Username)), req.Password)
	if err != nil {
		return nil, err
	}

	// Return user profile
	profile, err := uu.userRepo.GetUserProfile(ctx, user.ID)
	if err != nil {
		return nil, err
	}

	return profile, nil
}

// GetUserProfile retrieves user profile by ID
func (uu *UserUsecase) GetUserProfile(ctx context.Context, userID string) (*domain.UserProfile, error) {
	return uu.userRepo.GetUserProfile(ctx, userID)
}

// UpdateProfile updates user profile information
func (uu *UserUsecase) UpdateProfile(ctx context.Context, userID string, req *domain.UpdateProfileRequest) (*domain.UserProfile, error) {
	// Validate input
	if err := uu.validateUpdateProfileRequest(req); err != nil {
		return nil, err
	}

	// Prepare updates
	updates := make(map[string]interface{})

	if req.FirstName != "" {
		updates["first_name"] = strings.TrimSpace(req.FirstName)
	}
	if req.LastName != "" {
		updates["last_name"] = strings.TrimSpace(req.LastName)
	}
	if req.Email != "" {
		updates["email"] = strings.ToLower(strings.TrimSpace(req.Email))
	}
	if req.Bio != "" {
		updates["bio"] = strings.TrimSpace(req.Bio)
	}
	if req.Avatar != "" {
		updates["avatar"] = strings.TrimSpace(req.Avatar)
	}

	// Update user
	err := uu.userRepo.UpdateUser(ctx, userID, updates)
	if err != nil {
		return nil, err
	}

	// Return updated profile
	return uu.userRepo.GetUserProfile(ctx, userID)
}

// ChangePassword changes user password
func (uu *UserUsecase) ChangePassword(ctx context.Context, userID string, req *domain.ChangePasswordRequest) error {
	// Validate input
	if strings.TrimSpace(req.CurrentPassword) == "" || strings.TrimSpace(req.NewPassword) == "" {
		return errors.New("current password and new password are required")
	}

	if len(req.NewPassword) < 6 {
		return errors.New("new password must be at least 6 characters long")
	}

	// Get user to verify current password
	user, err := uu.userRepo.GetUserByID(ctx, userID)
	if err != nil {
		return errors.New("user not found")
	}

	// Verify current password
	_, err = uu.userRepo.VerifyPassword(ctx, user.Username, req.CurrentPassword)
	if err != nil {
		return errors.New("current password is incorrect")
	}

	// Update password
	return uu.userRepo.UpdatePassword(ctx, userID, req.NewPassword)
}

// validateSignupRequest validates signup request
func (uu *UserUsecase) validateSignupRequest(req *domain.SignupRequest) error {
	if strings.TrimSpace(req.Username) == "" {
		return errors.New("username is required")
	}
	if len(strings.TrimSpace(req.Username)) < 3 {
		return errors.New("username must be at least 3 characters long")
	}
	if len(strings.TrimSpace(req.Username)) > 20 {
		return errors.New("username must be less than 20 characters")
	}
	if strings.TrimSpace(req.Email) == "" {
		return errors.New("email is required")
	}
	if !uu.isValidEmail(strings.TrimSpace(req.Email)) {
		return errors.New("invalid email format")
	}
	if strings.TrimSpace(req.Password) == "" {
		return errors.New("password is required")
	}
	if len(req.Password) < 6 {
		return errors.New("password must be at least 6 characters long")
	}
	if strings.TrimSpace(req.FirstName) == "" {
		return errors.New("first name is required")
	}
	if strings.TrimSpace(req.LastName) == "" {
		return errors.New("last name is required")
	}
	return nil
}

// validateUpdateProfileRequest validates profile update request
func (uu *UserUsecase) validateUpdateProfileRequest(req *domain.UpdateProfileRequest) error {
	if req.Email != "" && !uu.isValidEmail(strings.TrimSpace(req.Email)) {
		return errors.New("invalid email format")
	}
	return nil
}

// isValidEmail checks if email format is valid
func (uu *UserUsecase) isValidEmail(email string) bool {
	return strings.Contains(email, "@") && strings.Contains(email, ".")
}
