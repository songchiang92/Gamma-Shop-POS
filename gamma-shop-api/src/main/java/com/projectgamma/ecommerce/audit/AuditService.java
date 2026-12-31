package com.projectgamma.ecommerce.audit;

import com.projectgamma.ecommerce.audit.dto.OrderAuditEntry;
import com.projectgamma.ecommerce.audit.dto.UserActionEntry;
import com.projectgamma.ecommerce.common.dto.PageResponse;
import com.projectgamma.ecommerce.order.OrderAuditLogRepository;
import com.projectgamma.ecommerce.security.CustomUserDetails;
import com.projectgamma.ecommerce.user.Role;
import com.projectgamma.ecommerce.user.User;
import com.projectgamma.ecommerce.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Back Office audit module: trackUserActions() plus read access to both
 * audit trails (order status changes and user actions).
 */
@Service
@RequiredArgsConstructor
public class AuditService {

    private static final int MAX_DETAILS = 500; // size of the database column

    private final UserActionLogRepository userActionLogRepository;
    private final OrderAuditLogRepository orderAuditLogRepository;
    private final UserRepository userRepository;

    /** Records an action of the person making the current request. */
    @Transactional
    public void track(String action, String details) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        User user = authentication != null && authentication.getPrincipal() instanceof CustomUserDetails principal
                ? principal.getUser() : null;
        track(user, action, details);
    }

    /** Joins the caller's transaction, so an action that fails and is undone is not recorded. */
    @Transactional
    public void track(User user, String action, String details) {
        UserActionLog log = UserActionLog.builder()
                .user(user == null ? null : userRepository.getReferenceById(user.getId()))
                .action(action)
                .details(details != null && details.length() > MAX_DETAILS
                        ? details.substring(0, MAX_DETAILS) : details)
                .build();
        userActionLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<OrderAuditEntry> orderAudit(Long orderId) {
        return orderAuditLogRepository.findByOrderIdOrderByCreatedAtAsc(orderId).stream()
                .map(log -> new OrderAuditEntry(
                        log.getId(),
                        log.getActor() == null ? null : log.getActor().getId(),
                        log.getAction(),
                        log.getFromStatus(),
                        log.getToStatus(),
                        log.getDetails(),
                        log.getCreatedAt()))
                .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<UserActionEntry> userActions(Long userId, Role role, Pageable pageable) {
        return PageResponse.of(userActionLogRepository.search(userId, role, pageable).map(log -> new UserActionEntry(
                log.getId(),
                log.getUser() == null ? null : log.getUser().getId(),
                log.getUser() == null ? null : log.getUser().getEmail(),
                log.getUser() == null ? null : log.getUser().getRole(),
                log.getAction(),
                log.getDetails(),
                log.getCreatedAt())));
    }
}
