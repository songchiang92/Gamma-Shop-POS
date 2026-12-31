package com.projectgamma.ecommerce.order;

import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    boolean existsByProductId(Long productId);

    boolean existsByProductIdAndOrderUserIdAndOrderStatus(Long productId, Long userId, OrderStatus status);
}
