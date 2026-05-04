package com.notify.app.web.dto;

import java.time.Instant;

public record NotificationPayload(
        Long id, String fromUsername, String message, String soundId, Instant createdAt, boolean read) {}
