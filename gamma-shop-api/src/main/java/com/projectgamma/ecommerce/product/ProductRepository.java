package com.projectgamma.ecommerce.product;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {

    Page<Product> findByActiveTrue(Pageable pageable);

    @Query("select p from Product p where p.active = true and "
            + "(lower(p.name) like lower(concat('%', :q, '%')) "
            + "or lower(p.sku) like lower(concat('%', :q, '%')) "
            + "or lower(p.description) like lower(concat('%', :q, '%')))")
    Page<Product> search(@Param("q") String q, Pageable pageable);

    /** An empty q matches everything; categoryId is optional. */
    @Query("select p from Product p where p.active = true and p.price between :min and :max "
            + "and p.slotQuantity >= :minStock and (:categoryId is null or p.category.id = :categoryId) "
            + "and (lower(p.name) like lower(concat('%', :q, '%')) "
            + "or lower(p.sku) like lower(concat('%', :q, '%')) "
            + "or lower(p.description) like lower(concat('%', :q, '%')))")
    Page<Product> filter(@Param("q") String q, @Param("min") BigDecimal min, @Param("max") BigDecimal max,
                         @Param("minStock") int minStock, @Param("categoryId") Long categoryId, Pageable pageable);

    @Query("select p from Product p where p.active = true and p.slotQuantity <= p.lowStockThreshold "
            + "order by p.slotQuantity, p.name")
    List<Product> findLowStock();

    boolean existsBySku(String sku);

    boolean existsBySkuAndIdNot(String sku, Long id);
}
