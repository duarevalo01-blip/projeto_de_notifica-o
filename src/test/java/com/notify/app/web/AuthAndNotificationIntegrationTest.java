package com.notify.app.web;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.notify.app.web.dto.LoginRequest;
import com.notify.app.web.dto.RegisterRequest;
import com.notify.app.web.dto.SendNotificationRequest;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
class AuthAndNotificationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void registerLoginSendAndList() throws Exception {
        mockMvc.perform(
                        post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                        new RegisterRequest("alice", "alice@test.com", "secret12"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty());

        mockMvc.perform(
                        post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                        new RegisterRequest("bob", "bob@test.com", "secret12"))))
                .andExpect(status().isCreated());

        MvcResult login = mockMvc.perform(
                        post("/api/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                        new LoginRequest("alice", "secret12"))))
                .andExpect(status().isOk())
                .andReturn();

        String token = objectMapper
                .readTree(login.getResponse().getContentAsString())
                .get("token")
                .asText();

        mockMvc.perform(post("/api/notifications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new SendNotificationRequest(
                                "bob", "Olá Bob!", "soft-bell"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Olá Bob!"));

        MvcResult bobLogin = mockMvc.perform(
                        post("/api/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(new LoginRequest("bob", "secret12"))))
                .andExpect(status().isOk())
                .andReturn();

        String bobToken = objectMapper
                .readTree(bobLogin.getResponse().getContentAsString())
                .get("token")
                .asText();

        mockMvc.perform(get("/api/notifications").header("Authorization", "Bearer " + bobToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].fromUsername").value("alice"))
                .andExpect(jsonPath("$[0].soundId").value("soft-bell"));
    }

    @Test
    void duplicateUsernameReturns400() throws Exception {
        var body = new RegisterRequest("dup", "dup1@test.com", "secret12");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new RegisterRequest("dup", "dup2@test.com", "secret12"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error", containsString("usuário")));
    }

    @Test
    void invalidSoundReturns400() throws Exception {
        String id = UUID.randomUUID().toString().substring(0, 8);
        String u1 = "snd1_" + id;
        String u2 = "snd2_" + id;
        mockMvc.perform(
                        post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                        new RegisterRequest(u1, u1 + "@test.com", "secret12"))))
                .andExpect(status().isCreated());
        mockMvc.perform(
                        post("/api/auth/register")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(
                                        new RegisterRequest(u2, u2 + "@test.com", "secret12"))))
                .andExpect(status().isCreated());

        MvcResult login = mockMvc.perform(
                        post("/api/auth/login")
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(objectMapper.writeValueAsString(new LoginRequest(u1, "secret12"))))
                .andExpect(status().isOk())
                .andReturn();
        String token = objectMapper
                .readTree(login.getResponse().getContentAsString())
                .get("token")
                .asText();

        mockMvc.perform(post("/api/notifications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(
                                new SendNotificationRequest(u2, "x", "som-inexistente"))))
                .andExpect(status().isBadRequest());
    }
}
