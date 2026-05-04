package com.notify.app.web.dto;

import java.time.Instant;

public record FriendRequestDto(Long id, String fromUsername, String toUsername, Instant createdAt, String status) {}
