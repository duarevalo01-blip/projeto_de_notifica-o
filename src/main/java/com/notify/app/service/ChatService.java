package com.notify.app.service;

import com.notify.app.domain.ChatMessage;
import com.notify.app.domain.User;
import com.notify.app.repo.ChatMessageRepository;
import com.notify.app.repo.UserRepository;
import com.notify.app.web.dto.ChatMessageDto;
import com.notify.app.web.dto.SendChatBody;
import java.util.List;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChatService {

    private final ChatMessageRepository chatMessageRepository;
    private final UserRepository userRepository;
    private final FriendService friendService;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatService(
            ChatMessageRepository chatMessageRepository,
            UserRepository userRepository,
            FriendService friendService,
            SimpMessagingTemplate messagingTemplate) {
        this.chatMessageRepository = chatMessageRepository;
        this.userRepository = userRepository;
        this.friendService = friendService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> history(String peerUsername) {
        User me = currentUser();
        User peer = userRepository
                .findByUsername(peerUsername.trim())
                .orElseThrow(() -> new IllegalArgumentException("Utilizador não encontrado"));
        if (!friendService.areFriends(me, peer)) {
            throw new IllegalArgumentException("Só podes conversar com amigos");
        }
        return chatMessageRepository.findConversation(me.getId(), peer.getId()).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public ChatMessageDto send(String peerUsername, SendChatBody body) {
        User me = currentUser();
        User peer = userRepository
                .findByUsername(peerUsername.trim())
                .orElseThrow(() -> new IllegalArgumentException("Utilizador não encontrado"));
        if (!friendService.areFriends(me, peer)) {
            throw new IllegalArgumentException("Só podes conversar com amigos");
        }
        ChatMessage m = new ChatMessage();
        m.setFromUser(me);
        m.setToUser(peer);
        m.setContent(body.content().trim());
        chatMessageRepository.save(m);
        ChatMessageDto dto = toDto(m);
        messagingTemplate.convertAndSendToUser(peer.getUsername(), "/queue/chat", dto);
        return dto;
    }

    private User currentUser() {
        String name = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(name).orElseThrow();
    }

    private ChatMessageDto toDto(ChatMessage m) {
        return new ChatMessageDto(
                m.getId(),
                m.getFromUser().getUsername(),
                m.getToUser().getUsername(),
                m.getContent(),
                m.getCreatedAt());
    }
}
