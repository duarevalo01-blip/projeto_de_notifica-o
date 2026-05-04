package com.notify.app.web;

import com.notify.app.service.FriendService;
import com.notify.app.web.dto.FriendRequestDto;
import com.notify.app.web.dto.FriendSummary;
import com.notify.app.web.dto.SendFriendRequestBody;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friendService;

    public FriendController(FriendService friendService) {
        this.friendService = friendService;
    }

    @PostMapping("/requests")
    public ResponseEntity<FriendRequestDto> send(@Valid @RequestBody SendFriendRequestBody body) {
        String me = SecurityContextHolder.getContext().getAuthentication().getName();
        return ResponseEntity.status(HttpStatus.CREATED).body(friendService.sendRequest(me, body));
    }

    @GetMapping("/requests/incoming")
    public List<FriendRequestDto> incoming() {
        return friendService.incoming();
    }

    @GetMapping("/requests/outgoing")
    public List<FriendRequestDto> outgoing() {
        return friendService.outgoing();
    }

    @PostMapping("/requests/{id}/accept")
    public FriendRequestDto accept(@PathVariable long id) {
        return friendService.accept(id);
    }

    @PostMapping("/requests/{id}/reject")
    public FriendRequestDto reject(@PathVariable long id) {
        return friendService.reject(id);
    }

    @GetMapping
    public List<FriendSummary> listFriends() {
        return friendService.friends();
    }
}
