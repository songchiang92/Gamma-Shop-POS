package com.projectgamma.ecommerce.review.dto;

/** review is null when the customer has not written one yet. */
public record MyReviewResponse(
        boolean canReview,
        ReviewResponse review
) {
}
