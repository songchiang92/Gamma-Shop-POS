package com.projectgamma.ecommerce.category.dto;

import com.projectgamma.ecommerce.category.Category;

public record CategoryResponse(
        Long id,
        String name
) {
    public static CategoryResponse from(Category category) {
        return new CategoryResponse(category.getId(), category.getName());
    }
}
