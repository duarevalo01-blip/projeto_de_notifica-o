package com.notify.app.service;

import com.notify.app.domain.AppNotification;
import com.notify.app.domain.User;
import com.notify.app.repo.AppNotificationRepository;
import com.notify.app.repo.UserRepository;
import com.notify.app.web.dto.NotificationPayload;
import com.notify.app.web.dto.SendNotificationRequest;
import com.notify.app.web.dto.UserSearchHit;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class NotificationService {

    public static final Set<String> ALLOWED_SOUNDS =
            Set.of("soft-bell", "digital-ping", "gentle-chime", "urgent-beep", "minimal-tick");

    private final AppNotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(
            AppNotificationRepository notificationRepository,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public NotificationPayload send(String fromUsername, SendNotificationRequest req) {
        if (!ALLOWED_SOUNDS.contains(req.soundId())) {
            throw new IllegalArgumentException("Som inválido");
        }
        User from = userRepository
                .findByUsername(fromUsername)
                .orElseThrow(() -> new IllegalStateException("Remetente não encontrado"));
        User to = userRepository
                .findByUsername(req.toUsername().trim())
                .orElseThrow(() -> new IllegalArgumentException("Destinatário não existe"));
        if (from.getId().equals(to.getId())) {
            throw new IllegalArgumentException("Não é possível enviar para si mesmo");
        }
        AppNotification n = new AppNotification();
        n.setFromUser(from);
        n.setToUser(to);
        n.setMessage(req.message());
        n.setSoundId(req.soundId());
        notificationRepository.save(n);
        NotificationPayload payload = toPayload(n);
        messagingTemplate.convertAndSendToUser(to.getUsername(), "/queue/notifications", payload);
        return payload;
    }

    @Transactional(readOnly = true)
    public List<NotificationPayload> listForCurrentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User u = userRepository.findByUsername(username).orElseThrow();
        return notificationRepository.findByToUserOrderByCreatedAtDesc(u).stream()
                .map(this::toPayload)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<String> listUsernamesExcept(String currentUsername) {
        return userRepository.findAll().stream()
                .map(User::getUsername)
                .filter(name -> !name.equals(currentUsername))
                .sorted()
                .toList();
    }

    @Transactional(readOnly = true)
    public List<UserSearchHit> searchUsers(String currentUsername, String query, int limit) {
        User me = userRepository.findByUsername(currentUsername).orElseThrow();
        String q = query == null ? "" : query.trim();
        if (q.length() < 1) {
            return List.of();
        }
        int cap = Math.min(Math.max(limit, 1), 50);
        return userRepository.searchOthers(me.getId(), q, PageRequest.of(0, cap)).stream()
                .map(u -> new UserSearchHit(u.getUsername(), u.hasProfilePhoto()))
                .toList();
    }

    @Transactional
    public void clearInboxForCurrentUser() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User u = userRepository.findByUsername(username).orElseThrow();
        notificationRepository.deleteByToUser(u);
    }

    private NotificationPayload toPayload(AppNotification n) {
        return new NotificationPayload(
                n.getId(),
                n.getFromUser().getUsername(),
                n.getMessage(),
                n.getSoundId(),
                n.getCreatedAt(),
                n.isReadFlag());
    }
}
