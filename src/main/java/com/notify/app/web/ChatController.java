package com.notify.app.web;

import com.notify.app.service.ChatService;
import com.notify.app.web.dto.ChatMessageDto;
import com.notify.app.web.dto.SendChatBody;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping("/{peerUsername}/messages")
    public List<ChatMessageDto> history(@PathVariable String peerUsername) {
        return chatService.history(peerUsername);
    }

    @PostMapping("/{peerUsername}/messages")
    public ChatMessageDto send(@PathVariable String peerUsername, @Valid @RequestBody SendChatBody body) {
        return chatService.send(peerUsername, body);
    }
}
