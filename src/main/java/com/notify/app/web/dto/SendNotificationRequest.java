package com.notify.app.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendNotificationRequest(
        @NotBlank @Size(max = 64) String toUsername,
        @NotBlank @Size(max = 2000) String message,
        @NotBlank @Size(max = 32) String soundId) {}
