package com.projectgamma.ecommerce.auth;

import com.projectgamma.ecommerce.audit.AuditService;
import com.projectgamma.ecommerce.auth.dto.ForgotPasswordRequest;
import com.projectgamma.ecommerce.notification.NotificationService;
import com.projectgamma.ecommerce.user.User;
import com.projectgamma.ecommerce.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ForgotPasswordTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private AuditService auditService;
    @InjectMocks
    private AuthService authService;

    private final User user = User.builder().email("known@shop.local").build();

    @BeforeEach
    void knownUser() {
        when(userRepository.findByEmail("known@shop.local")).thenReturn(Optional.of(user));
    }

    @Test
    void hidesTokenAndWhetherTheAccountExistsByDefault() {
        when(userRepository.findByEmail("nobody@shop.local")).thenReturn(Optional.empty());

        var known = authService.forgotPassword(new ForgotPasswordRequest("known@shop.local"));
        var unknown = authService.forgotPassword(new ForgotPasswordRequest("nobody@shop.local"));

        assertThat(known).containsOnlyKeys("message").isEqualTo(unknown);
        verify(notificationService).passwordReset(eq(user), anyString()); // still sent to the owner
    }

    @Test
    void returnsTokenWhenLocalDevelopmentSettingIsOn() {
        ReflectionTestUtils.setField(authService, "exposeResetToken", true);

        assertThat(authService.forgotPassword(new ForgotPasswordRequest("known@shop.local")))
                .containsKey("devResetToken");
    }
}
