package com.ece.ece_website.controller;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;

/** Keep existing public PDF URLs, with explicit download headers and bounded paths. */
@RestController
public class ProjectPdfController {
    private final Path directory = Path.of(System.getProperty("user.dir"), "uploads", "pdf").toAbsolutePath().normalize();

    @GetMapping("/uploads/pdf/{filename}")
    public ResponseEntity<Resource> download(@PathVariable String filename) throws IOException {
        Path file = directory.resolve(filename).normalize();
        if (!filename.toLowerCase(java.util.Locale.ROOT).endsWith(".pdf") || filename.contains("/") || filename.contains("\\")
                || !directory.equals(file.getParent()) || !Files.isRegularFile(file)
                || !file.toRealPath().startsWith(directory.toRealPath())) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Project document unavailable");
        }
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF)
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename, StandardCharsets.UTF_8).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .body(new FileSystemResource(file));
    }
}
