package com.projectgamma.ecommerce.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Where uploaded files are kept. Uses app.uploads.dir when it is set. Otherwise it is
 * gamma-shop-api/uploads, whether the app is started from the project folder or from gamma-shop-api,
 * so the project works from any folder on any computer.
 */
@Component
public class UploadsFolder {

    private final Path root;

    public UploadsFolder(@Value("${app.uploads.dir:}") String configured) {
        this.root = resolve(configured, Path.of(""));
    }

    static Path resolve(String configured, Path startedFrom) {
        Path base = startedFrom.toAbsolutePath();
        if (configured != null && !configured.isBlank()) {
            return base.resolve(configured.trim()).normalize();
        }
        Path api = base.resolve("gamma-shop-api");
        return (Files.isDirectory(api) ? api : base).resolve("uploads").normalize();
    }

    public Path root() {
        return root;
    }

    public Path products() {
        return root.resolve("products");
    }
}
