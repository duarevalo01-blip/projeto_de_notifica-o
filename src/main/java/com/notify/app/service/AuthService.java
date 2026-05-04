package com.notify.app.service;

import com.notify.app.domain.User;
import com.notify.app.repo.UserRepository;
import com.notify.app.web.dto.AuthResponse;
import com.notify.app.web.dto.LoginRequest;
import com.notify.app.web.dto.RegisterRequest;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByUsername(req.username())) {
            throw new IllegalArgumentException("Nome de usuário já existe");
        }
        if (userRepository.existsByEmail(req.email())) {
            throw new IllegalArgumentException("E-mail já cadastrado");
        }
        User u = new User();
        u.setUsername(req.username().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        userRepository.save(u);
        String token = jwtService.generateToken(u);
        return new AuthResponse(token, u.getUsername(), u.getId(), u.hasProfilePhoto());
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest req) {
        User user = userRepository
                .findByUsername(req.usernameOrEmail().trim())
                .or(() -> userRepository.findByEmail(req.usernameOrEmail().trim().toLowerCase()))
                .orElseThrow(() -> new IllegalArgumentException("Credenciais inválidas"));
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(user.getUsername(), req.password()));
        String token = jwtService.generateToken(user);
        return new AuthResponse(token, user.getUsername(), user.getId(), user.hasProfilePhoto());
    }
}
