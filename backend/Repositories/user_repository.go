package repositories

import (
	"context"
	"errors"
	domain "nextStepAi/Domain"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"golang.org/x/crypto/bcrypt"
)

type UserRepository struct {
	db *mongo.Database
}

func NewUserRepository(db *mongo.Database) *UserRepository {
	return &UserRepository{db: db}
}

// CreateUser creates a new user
func (ur *UserRepository) CreateUser(ctx context.Context, user *domain.User) error {
	// Hash the password
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(user.Password), bcrypt.DefaultCost)
	if err != nil {
		return err
	}
	user.Password = string(hashedPassword)

	// Set timestamps
	user.CreatedAt = time.Now()
	user.UpdatedAt = time.Now()
	user.IsActive = true

	// Check if username or email already exists
	existingUser, _ := ur.GetUserByUsername(ctx, user.Username)
	if existingUser != nil {
		return errors.New("username already exists")
	}

	existingUser, _ = ur.GetUserByEmail(ctx, user.Email)
	if existingUser != nil {
		return errors.New("email already exists")
	}

	collection := ur.db.Collection("users")
	result, err := collection.InsertOne(ctx, user)
	if err != nil {
		return err
	}

	// Set the generated ID back to the user object
	if oid, ok := result.InsertedID.(primitive.ObjectID); ok {
		user.ID = oid.Hex()
	}

	return nil
}

// GetUserByID retrieves a user by ID
func (ur *UserRepository) GetUserByID(ctx context.Context, id string) (*domain.User, error) {
	collection := ur.db.Collection("users")

	objectID, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return nil, err
	}

	var user domain.User
	err = collection.FindOne(ctx, bson.M{"_id": objectID}).Decode(&user)
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetUserByUsername retrieves a user by username
func (ur *UserRepository) GetUserByUsername(ctx context.Context, username string) (*domain.User, error) {
	collection := ur.db.Collection("users")

	var user domain.User
	err := collection.FindOne(ctx, bson.M{"username": username}).Decode(&user)
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// GetUserByEmail retrieves a user by email
func (ur *UserRepository) GetUserByEmail(ctx context.Context, email string) (*domain.User, error) {
	collection := ur.db.Collection("users")

	var user domain.User
	err := collection.FindOne(ctx, bson.M{"email": email}).Decode(&user)
	if err != nil {
		return nil, err
	}
	return &user, nil
}

// UpdateUser updates user information
func (ur *UserRepository) UpdateUser(ctx context.Context, id string, updates bson.M) error {
	collection := ur.db.Collection("users")

	objectID, err := primitive.ObjectIDFromHex(id)
	if err != nil {
		return err
	}

	updates["updated_at"] = time.Now()

	_, err = collection.UpdateOne(ctx, bson.M{"_id": objectID}, bson.M{"$set": updates})
	return err
}

// UpdatePassword updates user password
func (ur *UserRepository) UpdatePassword(ctx context.Context, id string, newPassword string) error {
	hashedPassword, err := bcrypt.GenerateFromPassword([]byte(newPassword), bcrypt.DefaultCost)
	if err != nil {
		return err
	}

	return ur.UpdateUser(ctx, id, bson.M{
		"password": string(hashedPassword),
	})
}

// VerifyPassword verifies a user's password
func (ur *UserRepository) VerifyPassword(ctx context.Context, username, password string) (*domain.User, error) {
	user, err := ur.GetUserByUsername(ctx, username)
	if err != nil {
		return nil, errors.New("invalid credentials")
	}

	err = bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(password))
	if err != nil {
		return nil, errors.New("invalid credentials")
	}

	return user, nil
}

// GetUserProfile retrieves user profile (without sensitive data)
func (ur *UserRepository) GetUserProfile(ctx context.Context, id string) (*domain.UserProfile, error) {
	user, err := ur.GetUserByID(ctx, id)
	if err != nil {
		return nil, err
	}

	profile := &domain.UserProfile{
		ID:        user.ID,
		Username:  user.Username,
		Email:     user.Email,
		FirstName: user.FirstName,
		LastName:  user.LastName,
		Avatar:    user.Avatar,
		Bio:       user.Bio,
		CreatedAt: user.CreatedAt,
		UpdatedAt: user.UpdatedAt,
	}

	return profile, nil
}
