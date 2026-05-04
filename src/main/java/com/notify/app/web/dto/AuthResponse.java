package com.notify.app.web.dto;

public record AuthResponse(String token, String username, Long userId, boolean hasAvatar) {}
