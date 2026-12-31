package com.projectgamma.ecommerce.security;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AuthRateLimitFilterTest {

    @Test
    void allowsRequestsAgainAfterAMinute() throws Exception {
        Clock clock = mock(Clock.class);
        when(clock.getZone()).thenReturn(ZoneOffset.UTC);
        when(clock.instant()).thenReturn(Instant.EPOCH);
        when(clock.millis()).thenReturn(0L);
        AuthRateLimitFilter filter = new AuthRateLimitFilter(1, clock);

        assertThat(call(filter).getStatus()).isEqualTo(200);
        when(clock.millis()).thenReturn(59_500L);
        MockHttpServletResponse blocked = call(filter);
        assertThat(blocked.getStatus()).isEqualTo(429);
        assertThat(blocked.getHeader("Retry-After")).isEqualTo("1");
        when(clock.millis()).thenReturn(60_000L);
        assertThat(call(filter).getStatus()).isEqualTo(200);
    }

    private MockHttpServletResponse call(AuthRateLimitFilter filter) throws Exception {
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(new MockHttpServletRequest("POST", "/api/auth/login"), response, new MockFilterChain());
        return response;
    }
}
