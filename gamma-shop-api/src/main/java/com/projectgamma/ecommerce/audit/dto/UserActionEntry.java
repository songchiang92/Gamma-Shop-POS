package com.projectgamma.ecommerce.audit.dto;

import com.projectgamma.ecommerce.user.Role;

import java.time.LocalDateTime;

public record UserActionEntry(
        Long id,
        Long userId,
        String userEmail,
        Role userRole,
        String action,
        String details,
        LocalDateTime createdAt
) {
}
