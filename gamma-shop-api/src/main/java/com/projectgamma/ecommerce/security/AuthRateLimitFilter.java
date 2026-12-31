package com.projectgamma.ecommerce.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.UrlPathHelper;

import java.io.IOException;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;

/**
 * Slows down password guessing and account spam: each client IP may call each
 * endpoint below a limited number of times per minute, then gets HTTP 429.
 *
 * Counters live in memory, so they reset on restart and are per server instance.
 * The IP is the direct connection's address; X-Forwarded-For is deliberately not
 * read here because any client can fake it.
 */
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MILLIS = 60_000;

    private static final Set<String> LIMITED_PATHS = Set.of(
            "/api/auth/login",
            "/api/auth/register",
            "/api/auth/forgot-password",
            "/api/auth/reset-password",
            "/api/auth/guest",
            "/api/auth/guest/convert");

    private final int requestsPerMinute;
    private final Clock clock;
    private final Map<String, Integer> counts = new HashMap<>();
    private long windowStart;

    public AuthRateLimitFilter(int requestsPerMinute, Clock clock) {
        if (requestsPerMinute < 1) {
            throw new IllegalArgumentException("app.security.auth-requests-per-minute must be at least 1");
        }
        this.requestsPerMinute = requestsPerMinute;
        this.clock = clock;
        this.windowStart = clock.millis();
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        // decoded path, so /api/auth/log%69n can't slip past the limit
        String path = UrlPathHelper.defaultInstance.getPathWithinApplication(request);
        if (!"POST".equals(request.getMethod()) || !LIMITED_PATHS.contains(path)) {
            filterChain.doFilter(request, response);
            return;
        }

        long retryAfterSeconds = secondsUntilAllowed(request.getRemoteAddr() + " " + path);
        if (retryAfterSeconds == 0) {
            filterChain.doFilter(request, response);
            return;
        }

        HttpStatus status = HttpStatus.TOO_MANY_REQUESTS;
        response.setStatus(status.value());
        response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(retryAfterSeconds));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        // same shape as GlobalExceptionHandler; no user input is included
        response.getWriter().write("""
                {"timestamp":"%s","status":%d,"error":"%s","message":"Too many attempts. Please try again in %d seconds."}"""
                .formatted(LocalDateTime.now(clock), status.value(), status.getReasonPhrase(), retryAfterSeconds));
    }

    /** Counts this request; returns 0 if it is allowed, otherwise the seconds left in the window. */
    private synchronized long secondsUntilAllowed(String key) {
        long now = clock.millis();
        if (now < windowStart || now - windowStart >= WINDOW_MILLIS) {
            counts.clear(); // new window; also keeps the map from growing forever
            windowStart = now;
        }
        if (counts.merge(key, 1, Integer::sum) <= requestsPerMinute) {
            return 0;
        }
        return (windowStart + WINDOW_MILLIS - now + 999) / 1000;
    }
}
