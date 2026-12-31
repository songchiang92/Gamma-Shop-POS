package com.projectgamma.ecommerce.review.dto;

import com.projectgamma.ecommerce.review.Review;

import java.time.LocalDateTime;

/** Reviews are public, so the author is shown by first name only. */
public record ReviewResponse(
        Long id,
        String authorName,
        int rating,
        String comment,
        LocalDateTime createdAt
) {
    public static ReviewResponse from(Review review) {
        String fullName = review.getUser().getFullName();
        String firstName = fullName == null || fullName.isBlank() ? "Customer" : fullName.trim().split("\\s+")[0];
        return new ReviewResponse(review.getId(), firstName, review.getRating(), review.getComment(),
                review.getCreatedAt());
    }
}
