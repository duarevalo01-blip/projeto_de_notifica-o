package com.notify.app.web;

import com.notify.app.service.UserProfileService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/avatars")
public class AvatarController {

    private final UserProfileService userProfileService;

    public AvatarController(UserProfileService userProfileService) {
        this.userProfileService = userProfileService;
    }

    @GetMapping("/{username}")
    public ResponseEntity<byte[]> avatar(@PathVariable String username) {
        try {
            byte[] body = userProfileService.avatarBytes(username);
            String mime = userProfileService.avatarMime(username);
            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_TYPE, mime)
                    .header(HttpHeaders.CACHE_CONTROL, "private, max-age=3600")
                    .body(body);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
