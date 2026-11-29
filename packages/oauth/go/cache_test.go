// Copyright (C) 2026 Garudex Labs.  All Rights Reserved.
// Caracal, a product of Garudex Labs

package oauth

import (
	"testing"
	"time"
)

func TestInMemoryTokenCacheExpiredUpdateKeepsExistingEntry(t *testing.T) {
	cache := MustInMemoryTokenCache(1)
	now := time.Now().Unix()

	cache.Set("subject-a", "resource", TokenExchangeResponse{
		AccessToken: "valid-a",
		IssuedAt:    now,
		ExpiresIn:   60,
	})
	cache.Set("subject-a", "resource", TokenExchangeResponse{
		AccessToken: "expired-a",
		IssuedAt:    now - 120,
		ExpiresIn:   60,
	})
	if token, ok := cache.Get("subject-a", "resource"); !ok || token.AccessToken != "valid-a" {
		t.Fatalf("expired update replaced the valid token: token=%q ok=%t", token.AccessToken, ok)
	}
	cache.Set("subject-b", "resource", TokenExchangeResponse{
		AccessToken: "valid-b",
		IssuedAt:    now,
		ExpiresIn:   60,
	})

	if _, ok := cache.Get("subject-a", "resource"); ok {
		t.Fatal("expected the oldest entry to be evicted")
	}
	if token, ok := cache.Get("subject-b", "resource"); !ok || token.AccessToken != "valid-b" {
		t.Fatalf("expected the newest entry to remain cached, got token=%q ok=%t", token.AccessToken, ok)
	}
}
