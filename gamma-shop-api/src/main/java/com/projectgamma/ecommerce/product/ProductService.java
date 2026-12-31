package com.projectgamma.ecommerce.product;

import com.projectgamma.ecommerce.audit.AuditService;
import com.projectgamma.ecommerce.audit.Changes;
import com.projectgamma.ecommerce.category.Category;
import com.projectgamma.ecommerce.category.CategoryRepository;
import com.projectgamma.ecommerce.common.dto.PageResponse;
import com.projectgamma.ecommerce.common.exception.ApiException;
import com.projectgamma.ecommerce.inventory.InventoryService;
import com.projectgamma.ecommerce.order.OrderItemRepository;
import com.projectgamma.ecommerce.product.dto.ProductImageResponse;
import com.projectgamma.ecommerce.product.dto.ProductRequest;
import com.projectgamma.ecommerce.product.dto.ProductResponse;
import com.projectgamma.ecommerce.promotion.Promotion;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

/**
 * Product module: create/update/delete/get/list/search/filter products,
 * plus the "slot" (stock) functions updateProductSlot and reslotProduct.
 */
@Service
@RequiredArgsConstructor
public class ProductService {

    private static final BigDecimal MAX_PRICE = new BigDecimal("999999999");

    private final ProductRepository productRepository;
    private final OrderItemRepository orderItemRepository;
    private final CategoryRepository categoryRepository;
    private final InventoryService inventoryService;
    private final AuditService auditService;

    // ---------- public catalog ----------

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> listProducts(Pageable pageable) {
        return PageResponse.of(productRepository.findByActiveTrue(pageable).map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public ProductResponse getProduct(Long id) {
        Product product = find(id);
        if (!product.isActive()) {
            throw ApiException.notFound("Product not found");
        }
        return toResponse(product);
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> searchProducts(String q, Pageable pageable) {
        return PageResponse.of(productRepository.search(q, pageable).map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> filterProducts(String q, Long categoryId, BigDecimal minPrice, BigDecimal maxPrice,
                                                        Boolean inStock, Pageable pageable) {
        BigDecimal min = minPrice == null ? BigDecimal.ZERO : minPrice;
        BigDecimal max = maxPrice == null ? MAX_PRICE : maxPrice;
        int minStock = Boolean.TRUE.equals(inStock) ? 1 : 0;
        return PageResponse.of(productRepository.filter(q, min, max, minStock, categoryId, pageable)
                .map(this::toResponse));
    }

    // ---------- admin ----------

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> listAllProducts(Pageable pageable) {
        return PageResponse.of(productRepository.findAll(pageable).map(this::toResponse));
    }

    /** Active products at or below their low-stock level, emptiest first. */
    @Transactional(readOnly = true)
    public List<ProductResponse> lowStockProducts() {
        return productRepository.findLowStock().stream().map(this::toResponse).toList();
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        if (productRepository.existsBySku(request.sku())) {
            throw ApiException.conflict("A product with this SKU already exists");
        }
        Product product = Product.builder()
                .sku(request.sku())
                .name(request.name())
                .description(request.description())
                .price(request.price())
                .slotQuantity(request.slotQuantity())
                .active(request.active() == null || request.active())
                .category(findCategory(request.categoryId()))
                .build();
        if (request.lowStockThreshold() != null) {
            product.setLowStockThreshold(request.lowStockThreshold());
        }
        product = productRepository.save(product);
        auditService.track("CREATE_PRODUCT", label(product) + ", price " + product.getPrice()
                + ", stock " + product.getSlotQuantity());
        return toResponse(product);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = find(id);
        if (productRepository.existsBySkuAndIdNot(request.sku(), id)) {
            throw ApiException.conflict("A product with this SKU already exists");
        }
        boolean wasLow = product.isLowStock();
        Category category = findCategory(request.categoryId());
        int lowStockThreshold = request.lowStockThreshold() == null
                ? product.getLowStockThreshold() : request.lowStockThreshold();
        auditService.track("UPDATE_PRODUCT", label(product) + ": " + new Changes()
                .add("SKU", product.getSku(), request.sku())
                .add("name", product.getName(), request.name())
                .add("price", product.getPrice(), request.price())
                .add("stock", product.getSlotQuantity(), request.slotQuantity())
                .add("active", product.isActive(), request.active() == null ? product.isActive() : request.active())
                .add("category", categoryName(product.getCategory()), categoryName(category))
                .add("low-stock level", product.getLowStockThreshold(), lowStockThreshold)
                .addNameOnly("description", product.getDescription(), request.description()));
        product.setSku(request.sku());
        product.setName(request.name());
        product.setDescription(request.description());
        product.setPrice(request.price());
        product.setSlotQuantity(request.slotQuantity());
        if (request.active() != null) {
            product.setActive(request.active());
        }
        product.setCategory(category);
        product.setLowStockThreshold(lowStockThreshold);
        inventoryService.alertIfNewlyLow(product, wasLow);
        return toResponse(productRepository.save(product));
    }

    /**
     * Deletes a product. If it is referenced by past orders it is deactivated
     * (soft delete) instead, so order history stays intact.
     */
    @Transactional
    public String deleteProduct(Long id) {
        Product product = find(id);
        if (orderItemRepository.existsByProductId(id)) {
            product.setActive(false);
            productRepository.save(product);
            auditService.track("DELETE_PRODUCT", label(product) + " deactivated, because it was ordered before");
            return "Product appears in past orders, so it was deactivated instead of deleted.";
        }
        productRepository.delete(product);
        auditService.track("DELETE_PRODUCT", label(product) + " deleted");
        return "Product deleted.";
    }

    /** updateProductSlot(): sets the absolute stock level. */
    @Transactional
    public ProductResponse updateProductSlot(Long id, int quantity) {
        Product product = find(id);
        boolean wasLow = product.isLowStock();
        auditService.track("SET_STOCK", label(product) + ": "
                + new Changes().add("stock", product.getSlotQuantity(), quantity));
        product.setSlotQuantity(quantity);
        inventoryService.alertIfNewlyLow(product, wasLow);
        return toResponse(productRepository.save(product));
    }

    /** reslotProduct(): adds stock back (restock / returned goods). */
    @Transactional
    public ProductResponse reslotProduct(Long id, int quantity) {
        Product product = find(id);
        product.setSlotQuantity(product.getSlotQuantity() + quantity);
        auditService.track("RESTOCK", label(product) + ": added " + quantity + ", now " + product.getSlotQuantity());
        return toResponse(productRepository.save(product));
    }

    // ---------- helpers ----------

    private String label(Product product) {
        return product.getName() + " (" + product.getSku() + ")";
    }

    private Category findCategory(Long id) {
        return id == null ? null : categoryRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Category not found"));
    }

    private String categoryName(Category category) {
        return category == null ? "none" : category.getName();
    }

    Product find(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Product not found"));
    }

    ProductResponse toResponse(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getSku(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getSlotQuantity(),
                inventoryService.availableQuantity(product),
                product.isActive(),
                product.getCategory() == null ? null : product.getCategory().getId(),
                product.getCategory() == null ? null : product.getCategory().getName(),
                product.getLowStockThreshold(),
                product.isLowStock(),
                product.getAverageRating(),
                product.getReviewCount() == null ? 0 : product.getReviewCount(),
                product.getImages().stream().map(ProductImageResponse::from).toList(),
                product.getPromotions().stream().map(Promotion::getCode).toList(),
                product.getCreatedAt());
    }
}
