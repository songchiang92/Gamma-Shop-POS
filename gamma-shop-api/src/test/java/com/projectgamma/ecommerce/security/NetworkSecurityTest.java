package com.projectgamma.ecommerce.security;

import com.projectgamma.ecommerce.auth.AuthController;
import com.projectgamma.ecommerce.auth.AuthService;
import com.projectgamma.ecommerce.config.SecurityConfig;
import com.projectgamma.ecommerce.config.UploadsFolder;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.net.URI;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Runs the real security filter chain; no database needed. Each test uses its own client IP. */
@WebMvcTest(controllers = AuthController.class, properties = {
        "app.security.allowed-origins=http://localhost:5173,https://shop.example",
        "app.security.auth-requests-per-minute=3"})
@Import({SecurityConfig.class, UploadsFolder.class})
class NetworkSecurityTest {

    private static final String UI = "http://localhost:5173";

    @Autowired
    private MockMvc mvc;
    @MockitoBean
    private AuthService authService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private CustomUserDetailsService userDetailsService;

    private MockHttpServletRequestBuilder login(String path, String ip) {
        return post(URI.create(path))
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                })
                .header("Origin", UI)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"a@b.com\",\"password\":\"whatever1\"}");
    }

    @Test
    void preflightAllowsEveryConfiguredOrigin() throws Exception {
        for (String origin : new String[]{UI, "https://shop.example"}) {
            mvc.perform(options("/api/auth/login").header("Origin", origin)
                            .header("Access-Control-Request-Method", "POST"))
                    .andExpect(status().isOk())
                    .andExpect(header().string("Access-Control-Allow-Origin", origin));
        }
    }

    @Test
    void preflightRejectsUnknownOrigin() throws Exception {
        mvc.perform(options("/api/auth/login").header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }

    @Test
    void sendsSecurityHeaders() throws Exception {
        mvc.perform(login("/api/auth/login", "10.0.0.1"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(header().exists("Content-Security-Policy"));
    }

    @Test
    void blocksAfterLimitPerIpAndStaysReadableByTheUi() throws Exception {
        for (int i = 0; i < 3; i++) {
            mvc.perform(login("/api/auth/login", "10.0.0.2")).andExpect(status().isOk());
        }
        mvc.perform(login("/api/auth/login", "10.0.0.2"))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"))
                .andExpect(header().string("Access-Control-Allow-Origin", UI))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.message").exists());
        // encoded spelling of the same path, and a spoofed proxy header, don't get around it
        mvc.perform(login("/api/auth/log%69n", "10.0.0.2")).andExpect(status().isTooManyRequests());
        mvc.perform(login("/api/auth/login", "10.0.0.2").header("X-Forwarded-For", "1.2.3.4"))
                .andExpect(status().isTooManyRequests());
        // other clients are unaffected
        mvc.perform(login("/api/auth/login", "10.0.0.3")).andExpect(status().isOk());
    }
}
