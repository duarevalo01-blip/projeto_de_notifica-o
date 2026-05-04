package com.notify.app.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.notify.app.web.dto.RegisterRequest;
import com.notify.app.web.dto.SendNotificationRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestTemplate;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ConcurrentNotificationLoadTest {

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void manyParallelPostsRemainStable() throws Exception {
        RestTemplate rt = new RestTemplate();
        String base = "http://127.0.0.1:" + port;
        String id = UUID.randomUUID().toString().substring(0, 8);
        String userA = "load_a_" + id;
        String userB = "load_b_" + id;

        register(rt, base, userA, userA + "@test.com");
        register(rt, base, userB, userB + "@test.com");

        String tokenA = login(rt, base, userA, "secret12");

        int threads = 40;
        int requestsPerThread = 25;
        ExecutorService pool = Executors.newFixedThreadPool(threads);
        AtomicInteger ok = new AtomicInteger();
        AtomicInteger fail = new AtomicInteger();
        List<Future<?>> futures = new ArrayList<>();

        for (int t = 0; t < threads; t++) {
            final int tid = t;
            futures.add(pool.submit((Callable<Void>) () -> {
                HttpHeaders headers = new HttpHeaders();
                headers.setBearerAuth(tokenA);
                headers.setContentType(MediaType.APPLICATION_JSON);
                for (int i = 0; i < requestsPerThread; i++) {
                    try {
                        var req = new SendNotificationRequest(
                                userB, "msg-" + tid + "-" + i, "digital-ping");
                        ResponseEntity<String> res = rt.postForEntity(
                                base + "/api/notifications",
                                new HttpEntity<>(objectMapper.writeValueAsString(req), headers),
                                String.class);
                        if (res.getStatusCode().is2xxSuccessful()) {
                            ok.incrementAndGet();
                        } else {
                            fail.incrementAndGet();
                        }
                    } catch (Exception e) {
                        fail.incrementAndGet();
                    }
                }
                return null;
            }));
        }
        for (Future<?> f : futures) {
            f.get();
        }
        pool.shutdown();

        int total = threads * requestsPerThread;
        assertEquals(total, ok.get(), "Esperava todas as requisições 2xx; falhas: " + fail.get());
        assertEquals(0, fail.get());

        String tokenB = login(rt, base, userB, "secret12");
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(tokenB);
        ResponseEntity<String> listRes =
                rt.exchange(base + "/api/notifications", org.springframework.http.HttpMethod.GET, new HttpEntity<>(h), String.class);
        assertTrue(listRes.getStatusCode().is2xxSuccessful());
        JsonNode arr = objectMapper.readTree(listRes.getBody());
        assertTrue(arr.isArray());
        assertEquals(total, arr.size());
    }

    private void register(RestTemplate rt, String base, String user, String email) throws Exception {
        var body = new RegisterRequest(user, email, "secret12");
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        rt.postForEntity(base + "/api/auth/register", new HttpEntity<>(objectMapper.writeValueAsString(body), headers), String.class);
    }

    private String login(RestTemplate rt, String base, String user, String pass) throws Exception {
        String json = "{\"usernameOrEmail\":\"" + user + "\",\"password\":\"" + pass + "\"}";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        ResponseEntity<String> res =
                rt.postForEntity(base + "/api/auth/login", new HttpEntity<>(json, headers), String.class);
        return objectMapper.readTree(res.getBody()).get("token").asText();
    }
}
