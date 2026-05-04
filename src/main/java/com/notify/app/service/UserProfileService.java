package com.notify.app.service;

import com.notify.app.domain.User;
import com.notify.app.repo.UserRepository;
import com.notify.app.web.dto.MeResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class UserProfileService {

    private final UserRepository userRepository;

    public UserProfileService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public MeResponse me() {
        User u = currentUser();
        return new MeResponse(u.getUsername(), u.getId(), u.hasProfilePhoto());
    }

    @Transactional(readOnly = true)
    public byte[] avatarBytes(String username) {
        User u = userRepository
                .findByUsername(username.trim())
                .orElseThrow(() -> new IllegalArgumentException("Utilizador não encontrado"));
        if (!u.hasProfilePhoto()) {
            throw new IllegalArgumentException("Sem foto de perfil");
        }
        return u.getProfilePhoto();
    }

    @Transactional(readOnly = true)
    public String avatarMime(String username) {
        User u = userRepository.findByUsername(username.trim()).orElseThrow();
        return u.getProfilePhotoMime() != null ? u.getProfilePhotoMime() : "image/jpeg";
    }

    @Transactional
    public MeResponse updateAvatar(MultipartFile file) {
        byte[] raw = ImageValidation.readAllOrThrow(file);
        String mime = ImageValidation.detectMimeOrThrow(raw);
        User u = currentUser();
        u.setProfilePhoto(raw);
        u.setProfilePhotoMime(mime);
        userRepository.save(u);
        return new MeResponse(u.getUsername(), u.getId(), true);
    }

    private User currentUser() {
        String name = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(name).orElseThrow();
    }
}
