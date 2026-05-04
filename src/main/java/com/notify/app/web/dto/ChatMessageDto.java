package com.notify.app.web.dto;

import java.time.Instant;

public record ChatMessageDto(Long id, String fromUsername, String toUsername, String content, Instant createdAt) {}
