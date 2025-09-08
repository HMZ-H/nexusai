package repositories

import (
	"context"
	domain "nextStepAi/Domain"
	"time"

	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/mongo"
)

type ChatRepository interface {
	SaveMessage(ctx context.Context, msg domain.ChatMessage) error
	GetHistory(ctx context.Context, userID string) ([]domain.ChatMessage, error)
	GetHistoryBySession(ctx context.Context, sessionID string) ([]domain.ChatMessage, error)
	CountMessagesBySession(ctx context.Context, sessionID string) (int, error)
}

type chatRepository struct {
	coll *mongo.Collection
}

func NewChatRepository(db *mongo.Database) ChatRepository {
	return &chatRepository{coll: db.Collection("chats")}
}

func (r *chatRepository) SaveMessage(ctx context.Context, msg domain.ChatMessage) error {
	msg.CreatedAt = time.Now()
	_, err := r.coll.InsertOne(ctx, msg)
	return err
}

func (r *chatRepository) GetHistory(ctx context.Context, userID string) ([]domain.ChatMessage, error) {
	cur, err := r.coll.Find(ctx, bson.M{"user_id": userID})
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var history []domain.ChatMessage
	for cur.Next(ctx) {
		var m domain.ChatMessage
		if err := cur.Decode(&m); err == nil {
			history = append(history, m)
		}
	}
	return history, nil
}

func (r *chatRepository) GetHistoryBySession(ctx context.Context, sessionID string) ([]domain.ChatMessage, error) {
	cur, err := r.coll.Find(ctx, bson.M{"session_id": sessionID})
	if err != nil {
		return nil, err
	}
	defer cur.Close(ctx)

	var history []domain.ChatMessage
	for cur.Next(ctx) {
		var m domain.ChatMessage
		if err := cur.Decode(&m); err == nil {
			history = append(history, m)
		}
	}
	return history, nil
}

func (r *chatRepository) CountMessagesBySession(ctx context.Context, sessionID string) (int, error) {
	count, err := r.coll.CountDocuments(ctx, bson.M{"session_id": sessionID})
	return int(count), err
}
