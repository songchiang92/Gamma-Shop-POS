package com.projectgamma.ecommerce.category;

import com.projectgamma.ecommerce.audit.AuditService;
import com.projectgamma.ecommerce.category.dto.CategoryResponse;
import com.projectgamma.ecommerce.common.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public List<CategoryResponse> list() {
        return categoryRepository.findAllByOrderByNameAsc().stream().map(CategoryResponse::from).toList();
    }

    @Transactional
    public CategoryResponse create(String name) {
        requireUnused(name.trim(), null);
        Category category = categoryRepository.save(Category.builder().name(name.trim()).build());
        auditService.track("CREATE_CATEGORY", category.getName());
        return CategoryResponse.from(category);
    }

    @Transactional
    public CategoryResponse rename(Long id, String name) {
        Category category = find(id);
        requireUnused(name.trim(), id);
        auditService.track("RENAME_CATEGORY", category.getName() + " to " + name.trim());
        category.setName(name.trim());
        return CategoryResponse.from(category);
    }

    /** Its products are kept, without a category (the database clears the link). */
    @Transactional
    public void delete(Long id) {
        Category category = find(id);
        categoryRepository.delete(category);
        auditService.track("DELETE_CATEGORY", category.getName());
    }

    private Category find(Long id) {
        return categoryRepository.findById(id).orElseThrow(() -> ApiException.notFound("Category not found"));
    }

    private void requireUnused(String name, Long ownId) {
        categoryRepository.findByNameIgnoreCase(name)
                .filter(existing -> !existing.getId().equals(ownId))
                .ifPresent(existing -> {
                    throw ApiException.conflict("A category with this name already exists");
                });
    }
}
