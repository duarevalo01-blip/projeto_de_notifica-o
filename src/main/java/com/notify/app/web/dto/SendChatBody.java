package com.notify.app.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendChatBody(@NotBlank @Size(max = 4000) String content) {}
