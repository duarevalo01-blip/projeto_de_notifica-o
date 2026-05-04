package com.notify.app.web;

import com.notify.app.service.NotificationService;
import com.notify.app.web.dto.NotificationPayload;
import com.notify.app.web.dto.SendNotificationRequest;
import com.notify.app.web.dto.UserSearchHit;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/sounds")
    public Map<String, List<String>> sounds() {
        return Map.of("ids", NotificationService.ALLOWED_SOUNDS.stream().sorted().toList());
    }

    @GetMapping("/users/search")
    public List<UserSearchHit> searchUsers(
            @RequestParam("q") String q, @RequestParam(value = "limit", defaultValue = "20") int limit) {
        String me = SecurityContextHolder.getContext().getAuthentication().getName();
        return notificationService.searchUsers(me, q, limit);
    }

    @DeleteMapping("/notifications")
    public ResponseEntity<Void> clearNotifications() {
        notificationService.clearInboxForCurrentUser();
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/notifications")
    public List<NotificationPayload> mine() {
        return notificationService.listForCurrentUser();
    }

    @PostMapping("/notifications")
    public ResponseEntity<NotificationPayload> send(@Valid @RequestBody SendNotificationRequest body) {
        String from = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.ok(notificationService.send(from, body));
    }
}
