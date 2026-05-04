package com.notify.app.service;

import com.notify.app.domain.FriendRequest;
import com.notify.app.domain.FriendRequestStatus;
import com.notify.app.domain.User;
import com.notify.app.repo.FriendRequestRepository;
import com.notify.app.repo.UserRepository;
import com.notify.app.web.dto.FriendRequestDto;
import com.notify.app.web.dto.FriendSummary;
import com.notify.app.web.dto.SendFriendRequestBody;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FriendService {

    private final FriendRequestRepository friendRequestRepository;
    private final UserRepository userRepository;

    public FriendService(FriendRequestRepository friendRequestRepository, UserRepository userRepository) {
        this.friendRequestRepository = friendRequestRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public FriendRequestDto sendRequest(String fromUsername, SendFriendRequestBody body) {
        User from = userRepository.findByUsername(fromUsername).orElseThrow();
        User to = userRepository
                .findByUsername(body.username().trim())
                .orElseThrow(() -> new IllegalArgumentException("Utilizador não encontrado"));
        if (from.getId().equals(to.getId())) {
            throw new IllegalArgumentException("Não podes enviar pedido a ti próprio");
        }
        if (areFriends(from, to)) {
            throw new IllegalArgumentException("Já são amigos");
        }
        if (friendRequestRepository.existsByFromUserAndToUserAndStatus(to, from, FriendRequestStatus.PENDING)) {
            throw new IllegalArgumentException("Esta pessoa já te enviou um pedido — aceita ou recusa primeiro");
        }
        if (friendRequestRepository.existsByFromUserAndToUserAndStatus(from, to, FriendRequestStatus.PENDING)) {
            throw new IllegalArgumentException("Já existe um pedido pendente para esta pessoa");
        }
        Optional<FriendRequest> existing = friendRequestRepository.findByFromUserAndToUser(from, to);
        if (existing.isPresent()) {
            FriendRequest fr = existing.get();
            if (fr.getStatus() == FriendRequestStatus.ACCEPTED) {
                throw new IllegalArgumentException("Já são amigos");
            }
            if (fr.getStatus() == FriendRequestStatus.PENDING) {
                throw new IllegalArgumentException("Pedido já pendente");
            }
            fr.setStatus(FriendRequestStatus.PENDING);
            friendRequestRepository.save(fr);
            return toDto(fr);
        }
        FriendRequest fr = new FriendRequest();
        fr.setFromUser(from);
        fr.setToUser(to);
        fr.setStatus(FriendRequestStatus.PENDING);
        friendRequestRepository.save(fr);
        return toDto(fr);
    }

    @Transactional(readOnly = true)
    public List<FriendRequestDto> incoming() {
        User me = currentUser();
        return friendRequestRepository.findByToUserAndStatusOrderByCreatedAtDesc(me, FriendRequestStatus.PENDING).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FriendRequestDto> outgoing() {
        User me = currentUser();
        return friendRequestRepository.findByFromUserAndStatusOrderByCreatedAtDesc(me, FriendRequestStatus.PENDING).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public FriendRequestDto accept(long requestId) {
        User me = currentUser();
        FriendRequest fr = friendRequestRepository.findById(requestId).orElseThrow();
        if (!fr.getToUser().getId().equals(me.getId())) {
            throw new IllegalArgumentException("Este pedido não é para ti");
        }
        if (fr.getStatus() != FriendRequestStatus.PENDING) {
            throw new IllegalArgumentException("Pedido já tratado");
        }
        fr.setStatus(FriendRequestStatus.ACCEPTED);
        friendRequestRepository.save(fr);
        return toDto(fr);
    }

    @Transactional
    public FriendRequestDto reject(long requestId) {
        User me = currentUser();
        FriendRequest fr = friendRequestRepository.findById(requestId).orElseThrow();
        if (!fr.getToUser().getId().equals(me.getId())) {
            throw new IllegalArgumentException("Este pedido não é para ti");
        }
        if (fr.getStatus() != FriendRequestStatus.PENDING) {
            throw new IllegalArgumentException("Pedido já tratado");
        }
        fr.setStatus(FriendRequestStatus.REJECTED);
        friendRequestRepository.save(fr);
        return toDto(fr);
    }

    @Transactional(readOnly = true)
    public List<FriendSummary> friends() {
        User me = currentUser();
        List<FriendRequest> rows =
                friendRequestRepository.findAllByUserAndStatus(me, FriendRequestStatus.ACCEPTED);
        LinkedHashSet<String> seen = new LinkedHashSet<>();
        List<FriendSummary> out = new ArrayList<>();
        for (FriendRequest fr : rows) {
            User other = fr.getFromUser().getId().equals(me.getId()) ? fr.getToUser() : fr.getFromUser();
            if (seen.add(other.getUsername())) {
                out.add(new FriendSummary(other.getUsername(), other.hasProfilePhoto()));
            }
        }
        return out;
    }

    @Transactional(readOnly = true)
    public boolean areFriends(User a, User b) {
        return friendRequestRepository
                .findAcceptedBetween(a, b, FriendRequestStatus.ACCEPTED)
                .isPresent();
    }

    @Transactional(readOnly = true)
    public boolean areFriendsByUsername(String u1, String u2) {
        User a = userRepository.findByUsername(u1).orElseThrow();
        User b = userRepository.findByUsername(u2).orElseThrow();
        return areFriends(a, b);
    }

    private User currentUser() {
        String name = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(name).orElseThrow();
    }

    private FriendRequestDto toDto(FriendRequest fr) {
        return new FriendRequestDto(
                fr.getId(),
                fr.getFromUser().getUsername(),
                fr.getToUser().getUsername(),
                fr.getCreatedAt(),
                fr.getStatus().name());
    }
}
