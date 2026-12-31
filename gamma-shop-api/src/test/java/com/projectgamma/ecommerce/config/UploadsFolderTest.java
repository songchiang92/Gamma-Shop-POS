package com.projectgamma.ecommerce.config;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;

class UploadsFolderTest {

    @TempDir
    Path project;

    @Test
    void isTheSameFolderFromTheProjectAndFromTheApiFolder() throws Exception {
        Path api = Files.createDirectory(project.resolve("gamma-shop-api"));
        assertEquals(api.resolve("uploads"), UploadsFolder.resolve("", project));
        assertEquals(api.resolve("uploads"), UploadsFolder.resolve("", api));
    }

    @Test
    void usesTheConfiguredFolder() {
        Path chosen = project.resolve("photos").toAbsolutePath();
        assertEquals(chosen, UploadsFolder.resolve(chosen.toString(), project));
        assertEquals(chosen, UploadsFolder.resolve("photos", project));
    }
}
