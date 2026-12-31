package com.projectgamma.ecommerce.review;

import com.projectgamma.ecommerce.audit.AuditService;
import com.projectgamma.ecommerce.audit.Changes;
import com.projectgamma.ecommerce.common.dto.PageResponse;
import com.projectgamma.ecommerce.common.exception.ApiException;
import com.projectgamma.ecommerce.order.OrderItemRepository;
import com.projectgamma.ecommerce.order.OrderStatus;
import com.projectgamma.ecommerce.product.Product;
import com.projectgamma.ecommerce.product.ProductRepository;
import com.projectgamma.ecommerce.review.dto.MyReviewResponse;
import com.projectgamma.ecommerce.review.dto.ReviewRequest;
import com.projectgamma.ecommerce.review.dto.ReviewResponse;
import com.projectgamma.ecommerce.user.Role;
import com.projectgamma.ecommerce.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Product reviews. Only customers with a completed order for the product can write one. */
@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> list(Long productId, Pageable pageable) {
        findProduct(productId);
        return PageResponse.of(reviewRepository.findByProductIdOrderByIdDesc(productId, pageable)
                .map(ReviewResponse::from));
    }

    @Transactional(readOnly = true)
    public MyReviewResponse mine(User user, Long productId) {
        return new MyReviewResponse(hasReceived(user, productId),
                reviewRepository.findByProductIdAndUserId(productId, user.getId())
                        .map(ReviewResponse::from).orElse(null));
    }

    /** Writes the customer's review, or replaces the one they already wrote. */
    @Transactional
    public ReviewResponse save(User user, Long productId, ReviewRequest request) {
        Product product = findProduct(productId);
        if (!hasReceived(user, productId)) {
            throw ApiException.forbidden("You can review a product after your order for it is completed");
        }
        String comment = request.comment() == null || request.comment().isBlank() ? null : request.comment().trim();
        Review review = reviewRepository.findByProductIdAndUserId(productId, user.getId()).orElse(null);
        if (review == null) {
            review = Review.builder().product(product).user(user).build();
            auditService.track(user, "WRITE_REVIEW", product.getName() + ": " + request.rating() + " of 5");
        } else {
            auditService.track(user, "UPDATE_REVIEW", product.getName() + ": " + new Changes()
                    .add("rating", review.getRating(), request.rating())
                    .addNameOnly("comment", review.getComment(), comment));
        }
        review.setRating(request.rating());
        review.setComment(comment);
        return ReviewResponse.from(reviewRepository.save(review));
    }

    /** Customers can delete their own review; admins can delete any. */
    @Transactional
    public void delete(User user, Long reviewId) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> ApiException.notFound("Review not found"));
        if (user.getRole() != Role.ADMIN && !review.getUser().getId().equals(user.getId())) {
            throw ApiException.forbidden("This review was written by someone else");
        }
        reviewRepository.delete(review);
        auditService.track(user, "DELETE_REVIEW", review.getProduct().getName() + ": review by "
                + review.getUser().getEmail());
    }

    private boolean hasReceived(User user, Long productId) {
        return orderItemRepository.existsByProductIdAndOrderUserIdAndOrderStatus(
                productId, user.getId(), OrderStatus.COMPLETED);
    }

    private Product findProduct(Long id) {
        return productRepository.findById(id).filter(Product::isActive)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
    }
}
