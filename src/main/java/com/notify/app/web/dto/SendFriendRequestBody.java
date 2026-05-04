package com.notify.app.web.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendFriendRequestBody(@NotBlank @Size(max = 64) String username) {}
