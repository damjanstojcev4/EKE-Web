package com.ece.ece_website.service;

import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;
import static com.ece.ece_website.service.ContentValidation.fail;

@Component
public class ProjectUploadValidation {
    public void check(MultipartFile file, boolean pdf) throws IOException {
        if (file == null) return;
        String name = Objects.toString(file.getOriginalFilename(), "").toLowerCase(Locale.ROOT);
        String mime = Objects.toString(file.getContentType(), "");
        if (file.isEmpty() || file.getSize() > (pdf ? 20L : 5L) * 1024 * 1024) fail("Invalid upload size");
        byte[] bytes = file.getBytes();
        boolean valid;
        if (pdf) valid = name.endsWith(".pdf") && mime.equals("application/pdf") && bytes.length >= 8
                && new String(bytes, 0, 5, StandardCharsets.US_ASCII).equals("%PDF-");
        else if (mime.equals("image/webp")) valid = name.endsWith(".webp") && bytes.length > 12
                && new String(bytes, 0, 4, StandardCharsets.US_ASCII).equals("RIFF")
                && new String(bytes, 8, 4, StandardCharsets.US_ASCII).equals("WEBP");
        else {
            String suffix = mime.equals("image/png") ? "png" : mime.equals("image/jpeg") ? "jpe?g" : mime.equals("image/gif") ? "gif" : "INVALID";
            valid = name.matches(".*\\." + suffix + "$");
            if (valid) {
                try (var stream = javax.imageio.ImageIO.createImageInputStream(new java.io.ByteArrayInputStream(bytes))) {
                    var readers = javax.imageio.ImageIO.getImageReaders(stream);
                    valid = readers.hasNext();
                    if (valid) {
                        var reader = readers.next();
                        try {
                            reader.setInput(stream);
                            String format = reader.getFormatName();
                            valid = format.matches("(?i)" + suffix) && reader.getWidth(0) > 0 && reader.getHeight(0) > 0;
                        } finally { reader.dispose(); }
                    }
                } catch (IOException | RuntimeException e) { valid = false; }
            }
        }
        if (!valid) fail("File contents do not match an allowed image or PDF");
    }
}
