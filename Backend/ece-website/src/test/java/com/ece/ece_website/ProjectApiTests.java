package com.ece.ece_website;

import com.ece.ece_website.entity.Project;
import com.ece.ece_website.repository.ProjectRepository;
import com.fasterxml.jackson.databind.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import java.nio.file.*;
import java.util.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest(properties={"spring.datasource.url=jdbc:h2:mem:project_qa;DB_CLOSE_DELAY=-1", "spring.jpa.hibernate.ddl-auto=create-drop"})
@AutoConfigureMockMvc
class ProjectApiTests {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired ProjectRepository projects;
    final List<Path> uploads = new ArrayList<>();
    static final byte[] PNG = Base64.getDecoder().decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
    static final byte[] PDF = "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n%%EOF".getBytes();
    Map<String,String> required() { return new LinkedHashMap<>(Map.of("title","QA project", "startDate","2026-11-01", "description","Summary", "background","Background text", "objectives","Objectives text", "implementation","Implementation text")); }
    MockMultipartHttpServletRequestBuilder form(String uuid, Map<String,String> fields) {
        var request = uuid == null ? multipart("/projects") : multipart(HttpMethod.PUT,"/projects/"+uuid);
        fields.forEach(request::param);
        request.with(user("editor").authorities(()->"ADMIN"));
        return request;
    }
    JsonNode save(String uuid, Map<String,String> fields) throws Exception {
        return json.readTree(mvc.perform(form(uuid, fields)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }
    void track(String url) { if(url != null && url.startsWith("/api/uploads/")) uploads.add(Path.of("uploads",url.substring("/api/uploads/".length()))); }
    MockMultipartFile image(String field) { return new MockMultipartFile(field,"qa.png","image/png",PNG); }
    MockMultipartFile pdf() { return new MockMultipartFile("pdf","qa.pdf","application/pdf",PDF); }
    @BeforeEach void reset() { projects.deleteAll(); }
    @AfterEach void cleanup() throws Exception { for(Path path: uploads) Files.deleteIfExists(path); }

    @Test void requiredOnlyAndUpdatesPersistThroughPublicDetails() throws Exception {
        JsonNode p = save(null, required()); String uuid=p.path("uuid").asText();
        assertThat(p.path("endDate").isNull()).isTrue(); assertThat(p.path("budget").asLong()).isZero();
        assertThat(p.path("background").asText()).isEqualTo("Background text");
        mvc.perform(get("/projects/slug/"+p.path("slug").asText())).andExpect(jsonPath("$.implementation").value("Implementation text"));
        Map<String,String> fields=required(); fields.put("status","Completed"); fields.put("title","Updated title"); fields.put("background","Updated background");
        p=save(uuid,fields); assertThat(p.path("status").asText()).isEqualTo("PAST");
        mvc.perform(get("/projects/get/"+uuid)).andExpect(jsonPath("$.title").value("Updated title")).andExpect(jsonPath("$.background").value("Updated background"));
        for(String status:List.of("Ongoing","Completed","ON_GOING","PAST")) { fields.put("status",status); save(uuid,fields); }
        fields.put("status","Upcoming"); mvc.perform(form(uuid,fields)).andExpect(status().isBadRequest());
        mvc.perform(delete("/projects/"+uuid).with(user("editor").authorities(()->"ADMIN"))).andExpect(status().isNoContent());
    }

    @Test void legacyReadsHandleMissingAndAmbiguousTitles() throws Exception {
        var first = save(null, required());
        mvc.perform(get("/projects/{title}", "QA project"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.uuid").value(first.path("uuid").asText()));
        mvc.perform(get("/projects/{title}", "Unknown project")).andExpect(status().isNotFound());
        var second = save(null, required());
        mvc.perform(get("/projects/{title}", "QA project")).andExpect(status().isConflict());
        mvc.perform(get("/projects/get/{uuid}", second.path("uuid").asText())).andExpect(status().isOk());
        mvc.perform(get("/projects/get/{uuid}", "invalid")).andExpect(status().isBadRequest());
        mvc.perform(get("/projects/get/{uuid}", UUID.randomUUID())).andExpect(status().isNotFound());
    }

    @Test void recentProjectsReturnsThreeNewest() throws Exception {
        for (int day = 1; day <= 4; day++) {
            var fields = required();
            fields.put("title", "Project " + day);
            var saved = save(null, fields);
            var project = projects.findByUuid(UUID.fromString(saved.path("uuid").asText())).orElseThrow();
            project.setDate(java.time.LocalDateTime.of(2026, 11, day, 12, 0));
            projects.saveAndFlush(project);
        }
        mvc.perform(get("/projects/recent"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[*].title").value(org.hamcrest.Matchers.contains("Project 4", "Project 3", "Project 2")));
    }
    @ParameterizedTest @ValueSource(strings={"title","startDate","description","background","objectives","implementation"})
    void requiredFieldsRejectMissingAndWhitespaceOnCreateAndUpdate(String field) throws Exception {
        String uuid=save(null,required()).path("uuid").asText();
        var missing=required(); missing.remove(field);
        mvc.perform(form(null,missing)).andExpect(status().isBadRequest());
        for(String value:List.of("", "   ")) {
            var fields=required(); fields.put(field,value);
            mvc.perform(form(null,fields)).andExpect(status().isBadRequest());
            mvc.perform(form(uuid,fields)).andExpect(status().isBadRequest());
        }
        // Missing section/date update fields may preserve valid saved values for API compatibility.
        mvc.perform(get("/projects/get/"+uuid)).andExpect(jsonPath("$.background").value("Background text"));
    }
    @Test void datesAndOptionalMetadataRoundTripAndClear() throws Exception {
        var fields=required(); fields.putAll(Map.of("programme","Erasmus+","grantValue","60000.25","currency","EUR","countries","Italy, North Macedonia","keyAction","Cooperation","actionType","Partnerships","website","https://example.org","topics","Media, Inclusion","endDate","2027-01-01"));
        var p=save(null,fields); String uuid=p.path("uuid").asText();
        for(String key:List.of("programme","countries","keyAction","actionType","website","topics","endDate","currency")) assertThat(p.path(key).asText()).isEqualTo(fields.get(key));
        assertThat(p.path("grantValue").decimalValue()).isEqualByComparingTo("60000.25");
        fields.put("endDate","2026-10-31"); mvc.perform(form(uuid,fields)).andExpect(status().isBadRequest());
        fields.put("endDate","not-a-date"); mvc.perform(form(null,fields)).andExpect(status().isBadRequest());
        fields.put("endDate",""); fields.put("startDate","2026-02-30"); mvc.perform(form(null,fields)).andExpect(status().isBadRequest());
        fields=required(); for(String key:List.of("programme","currency","countries","keyAction","actionType","website","topics","endDate")) fields.put(key,""); fields.put("clearGrantValue","true");
        p=save(uuid,fields); assertThat(p.path("grantValue").isNull()).isTrue(); assertThat(p.path("endDate").isNull()).isTrue();
    }
    @ParameterizedTest @ValueSource(strings={"EUR", "USD", "MKD"})
    void supportedCurrenciesPersistOnCreateAndUpdate(String currency) throws Exception {
        var fields=required(); fields.put("currency",currency); fields.put("grantValue","123.45");
        var p=save(null,fields); String uuid=p.path("uuid").asText();
        assertThat(p.path("currency").asText()).isEqualTo(currency);
        fields.put("currency","EUR".equals(currency)?"USD":"EUR"); save(uuid,fields);
        fields.put("currency",currency); save(uuid,fields);
        mvc.perform(get("/projects/get/"+uuid)).andExpect(jsonPath("$.currency").value(currency)).andExpect(jsonPath("$.grantValue").value(123.45));
    }
    @ParameterizedTest @ValueSource(strings={"GBP", "ABC", "eur", "EU", " EUR", "   "})
    void unsupportedCurrenciesRejectCreateAndUpdateWithoutChangingSavedValues(String currency) throws Exception {
        var fields=required(); fields.put("currency","EUR");
        String uuid=save(null,fields).path("uuid").asText(); fields.put("currency",currency);
        mvc.perform(form(null,fields)).andExpect(status().isBadRequest());
        mvc.perform(form(uuid,fields)).andExpect(status().isBadRequest());
        mvc.perform(get("/projects/get/"+uuid)).andExpect(jsonPath("$.currency").value("EUR"));
    }
    @Test void summaryAndPdfUploadReplaceRemoveAndPublicRetrieval() throws Exception {
        var result=mvc.perform(form(null,required()).file(image("image")).file(pdf())).andExpect(status().isOk()).andReturn();
        var p=json.readTree(result.getResponse().getContentAsString()); String uuid=p.path("uuid").asText();
        String oldImage=p.path("image").asText(), oldPdf=p.path("pdfUrl").asText(); track(oldImage); track(oldPdf);
        mvc.perform(get(oldImage.substring(4))).andExpect(status().isOk()).andExpect(content().bytes(PNG));
        mvc.perform(get(oldPdf.substring(4))).andExpect(status().isOk()).andExpect(content().contentType("application/pdf")).andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.startsWith("attachment;"))).andExpect(content().bytes(PDF));
        mvc.perform(get("/uploads/pdf/missing.pdf")).andExpect(status().isNotFound());
        p=json.readTree(mvc.perform(form(uuid,required()).file(image("image")).file(pdf())).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        track(p.path("image").asText()); track(p.path("pdfUrl").asText());
        assertThat(p.path("image").asText()).isNotEqualTo(oldImage); assertThat(p.path("pdfUrl").asText()).isNotEqualTo(oldPdf);
        var remove=required(); remove.put("removeImage","true"); remove.put("removePdf","true");
        p=save(uuid,remove); assertThat(p.path("image").isNull()).isTrue(); assertThat(p.path("pdfUrl").isNull()).isTrue();
        // Removing references must never delete a potentially shared old file.
        mvc.perform(get(oldPdf.substring(4))).andExpect(status().isOk());
    }
    @Test void partnerUploadsOneThroughEightPreserveOrderAndSupportReplacementAndRemoval() throws Exception {
        String uuid=save(null,required()).path("uuid").asText();
        var logos=json.createArrayNode();
        for(int n=0;n<8;n++) {
            String url=json.readTree(mvc.perform(multipart("/projects/media").file(image("file")).with(user("editor").authorities(()->"ADMIN"))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).path("url").asText(); track(url);
            mvc.perform(get(url.substring(4))).andExpect(content().bytes(PNG));
            logos.addObject().put("name","").put("alt","").put("url",url);
            var fields=required(); fields.put("partnerMediaJson",logos.toString());
            assertThat(save(uuid,fields).path("partnerMediaJson").asText()).isEqualTo(logos.toString());
        }
        logos.add(logos.get(0).deepCopy()); var fields=required(); fields.put("partnerMediaJson",logos.toString());
        mvc.perform(form(uuid,fields)).andExpect(status().isBadRequest()); logos.remove(8);
        var first=logos.remove(0); logos.add(first); fields.put("partnerMediaJson",logos.toString()); save(uuid,fields);
        logos.remove(0); fields.put("partnerMediaJson",logos.toString()); save(uuid,fields);
        logos.set(0, first); fields.put("partnerMediaJson",logos.toString()); save(uuid,fields);
        fields.put("partnerMediaJson","[]"); assertThat(save(uuid,fields).path("partnerMediaJson").asText()).isEqualTo("[]");
    }
    @Test void invalidUploadsAndUnauthorizedUploadsAreRejected() throws Exception {
        for(var file:List.of(new MockMultipartFile("file","bad.svg","image/svg+xml","<svg/>".getBytes()),new MockMultipartFile("file","bad.png","image/png","<script>fake</script>".getBytes()),new MockMultipartFile("file","bad.pdf","application/pdf","fake pdf".getBytes()),new MockMultipartFile("file","empty.png","image/png",new byte[0]),new MockMultipartFile("file","large.png","image/png",new byte[5*1024*1024+1]))) {
            mvc.perform(multipart("/projects/media").file(file).with(user("editor").authorities(()->"ADMIN"))).andExpect(status().isBadRequest());
        }
        mvc.perform(multipart("/projects/media").file(image("file")).servletPath("/projects/media")).andExpect(status().isUnauthorized());
        mvc.perform(multipart("/projects/media").file(image("file")).servletPath("/projects/media").with(user("reader").authorities(()->"USER"))).andExpect(status().isForbidden());
        mvc.perform(form(null,required()).file(new MockMultipartFile("pdf","bad.pdf","application/pdf","fake".getBytes()))).andExpect(status().isBadRequest());
    }
    @Test void legacyRecordsRemainReadableAndUnchangedRichBlocksSurviveEditing() throws Exception {
        var legacy=new Project(); legacy.setTitle("Legacy project"); legacy.setDescription("Old summary"); legacy.setBudget(123); legacy.setSlug("legacy-qa"); legacy=projects.save(legacy);
        mvc.perform(get("/projects/slug/legacy-qa")).andExpect(status().isOk()).andExpect(jsonPath("$.budget").value(123)).andExpect(jsonPath("$.background").value(""));
        var fields=required(); fields.put("contentJson","[{\"type\":\"heading\",\"text\":\"Background\"},{\"type\":\"paragraph\",\"text\":[{\"text\":\"Background text\",\"strong\":true}]}]");
        var p=save(legacy.getUuid().toString(),fields);
        assertThat(p.path("budget").asLong()).isEqualTo(123);
        assertThat(p.path("contentJson").asText()).contains("\"strong\":true");
    }
}
