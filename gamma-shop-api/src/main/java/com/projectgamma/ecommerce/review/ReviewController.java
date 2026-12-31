package com.projectgamma.ecommerce.review;

import com.projectgamma.ecommerce.common.dto.PageResponse;
import com.projectgamma.ecommerce.review.dto.MyReviewResponse;
import com.projectgamma.ecommerce.review.dto.ReviewRequest;
import com.projectgamma.ecommerce.review.dto.ReviewResponse;
import com.projectgamma.ecommerce.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/** Reading reviews is public. Everything under /api/reviews needs a login. */
@RestController
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/api/products/{productId}/reviews")
    public PageResponse<ReviewResponse> list(@PathVariable Long productId,
                                             @RequestParam(defaultValue = "0") int page,
                                             @RequestParam(defaultValue = "20") int size) {
        return reviewService.list(productId, PageRequest.of(page, size));
    }

    @GetMapping("/api/reviews/products/{productId}")
    public MyReviewResponse mine(@AuthenticationPrincipal CustomUserDetails principal,
                                 @PathVariable Long productId) {
        return reviewService.mine(principal.getUser(), productId);
    }

    @PutMapping("/api/reviews/products/{productId}")
    public ReviewResponse save(@AuthenticationPrincipal CustomUserDetails principal,
                               @PathVariable Long productId, @Valid @RequestBody ReviewRequest request) {
        return reviewService.save(principal.getUser(), productId, request);
    }

    @DeleteMapping("/api/reviews/{id}")
    public Map<String, String> delete(@AuthenticationPrincipal CustomUserDetails principal, @PathVariable Long id) {
        reviewService.delete(principal.getUser(), id);
        return Map.of("message", "Review deleted");
    }
}
