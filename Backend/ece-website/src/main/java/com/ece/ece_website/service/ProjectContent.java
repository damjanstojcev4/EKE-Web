package com.ece.ece_website.service;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.ArrayNode;
import org.springframework.stereotype.Component;
import java.util.*;

/** Named project sections use the existing article block storage and renderer. */
@Component
public class ProjectContent {
    private static final ObjectMapper JSON = new ObjectMapper();
    public static final List<String> SECTIONS = List.of("Background", "Objectives", "Implementation");

    public static String section(String content, String name) {
        StringBuilder text = new StringBuilder();
        boolean active = false;
        for (JsonNode block : read(content)) {
            if (block.path("type").asText().equals("heading")) {
                active = block.path("text").asText().trim().equalsIgnoreCase(name);
            } else if (active) {
                if (block.path("type").asText().equals("paragraph")) {
                    for (JsonNode run : block.path("text")) text.append(run.path("text").asText());
                } else if (block.path("type").asText().equals("markdown")) {
                    text.append(block.path("text").asText());
                } else if (block.path("type").asText().equals("list")) {
                    for (JsonNode item : block.path("items")) text.append(item.path("title").asText()).append(" ").append(item.path("text").asText()).append("\n");
                }
                text.append("\n");
            }
        }
        return text.toString().trim();
    }

    public String merge(String content, String background, String objectives, String implementation) {
        ArrayNode blocks = read(content);
        String[] values = { background, objectives, implementation };
        for (int i = 0; i < values.length; i++) {
            String value = values[i], name = SECTIONS.get(i);
            if (value == null || value.trim().equals(section(blocks.toString(), name))) continue;
            if (value.isBlank()) ContentValidation.fail(name + " is required");
            if (value.length() > 10000) ContentValidation.fail(name + " exceeds 10000 characters");
            ArrayNode updated = JSON.createArrayNode();
            boolean skip = false, inserted = false;
            for (JsonNode block : blocks) {
                if (block.path("type").asText().equals("heading")) {
                    skip = block.path("text").asText().trim().equalsIgnoreCase(name);
                    if (skip && !inserted) { append(updated, name, value); inserted = true; }
                }
                if (!skip) updated.add(block);
            }
            if (!inserted) append(updated, name, value);
            blocks = updated;
        }
        for (String name : SECTIONS) if (section(blocks.toString(), name).isBlank()) ContentValidation.fail(name + " is required");
        return blocks.toString();
    }

    private void append(ArrayNode blocks, String name, String value) {
        blocks.addObject().put("type", "heading").put("text", name);
        blocks.addObject().put("type", "markdown").put("text", value.trim());
    }
    private static ArrayNode read(String content) {
        try { JsonNode node = JSON.readTree(content == null || content.isBlank() ? "[]" : content); return node instanceof ArrayNode array ? array : JSON.createArrayNode(); }
        catch (Exception e) { return JSON.createArrayNode(); }
    }
}
