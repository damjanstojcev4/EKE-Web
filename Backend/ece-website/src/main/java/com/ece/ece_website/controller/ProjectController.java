package com.ece.ece_website.controller;

import com.ece.ece_website.dto.ProjectMapper;
import com.ece.ece_website.dto.ProjectResponseDTO;
import com.ece.ece_website.entity.Project;
import com.ece.ece_website.entity.ProjectStatus;
import com.ece.ece_website.service.ProjectService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/projects")
public class ProjectController {

    private static final String IMAGE_UPLOAD_DIR = System.getProperty("user.dir") + "/uploads/images/";
    private static final String PDF_UPLOAD_DIR = System.getProperty("user.dir") + "/uploads/pdf/";

    @Autowired
    private ProjectService projectService;

    @Autowired private com.ece.ece_website.service.ContentValidation validation;
    @Autowired private com.ece.ece_website.service.ProjectContent projectContent;
    @Autowired private com.ece.ece_website.service.ProjectUploadValidation uploadValidation;
    @PostMapping(value="/media", consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public java.util.Map<String,String> uploadSupportingMedia(@RequestParam("file") MultipartFile file) throws IOException {
        boolean pdf="application/pdf".equals(file.getContentType());
        uploadValidation.check(file, pdf);
        String filename=validation.upload(file,java.nio.file.Path.of(pdf?PDF_UPLOAD_DIR:IMAGE_UPLOAD_DIR),pdf);
        return java.util.Map.of("url","/api/uploads/"+(pdf?"pdf/":"images/")+filename);
    }
    @GetMapping("/public")
    public List<ProjectResponseDTO> publicProjects(@RequestParam(required=false) ProjectStatus status) {
        return projectService.findAll().stream().filter(p -> status == null || status == p.getStatus())
            .sorted(java.util.Comparator.comparing(Project::getId).reversed()).map(ProjectMapper::toDTO).toList();
    }
    @GetMapping("/slug/{slug}")
    public ProjectResponseDTO bySlug(@PathVariable String slug) {
        return projectService.findAll().stream().filter(p -> slug.equals(p.getSlug())).findFirst().map(ProjectMapper::toDTO)
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND,"Project unavailable"));
    }
    private void details(Project project, com.ece.ece_website.dto.ProjectDetailsRequest r) {
        if (r.slug()!=null && !r.slug().isBlank()) project.setSlug(validation.slug(r.slug()));
        if (project.getSlug()==null) project.setSlug("project-"+project.getUuid());
        if (projectService.findAll().stream().anyMatch(p -> p.getId()!=project.getId() && project.getSlug().equals(p.getSlug()))) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Slug already exists");
        if(r.resourcesJson()!=null) project.setResourcesJson(validation.mediaReferences(r.resourcesJson(),false));
        if(r.partnerMediaJson()!=null) {
            String media = validation.mediaReferences(r.partnerMediaJson(),true);
            try { if (new com.fasterxml.jackson.databind.ObjectMapper().readTree(media).size() > 8) validation.fail("Partners support a maximum of 8 logo images"); }
            catch (com.fasterxml.jackson.core.JsonProcessingException e) { validation.fail("Invalid partner logos"); }
            project.setPartnerMediaJson(media);
        }
        if (r.programme()!=null) project.setProgramme(validation.text(r.programme(),255));
        if (r.grantValue()!=null) { if(r.grantValue().signum()<0) validation.fail("Grant cannot be negative"); project.setGrantValue(r.grantValue()); }
        if (r.currency()!=null) { if(!r.currency().isEmpty() && !java.util.Set.of("EUR", "USD", "MKD").contains(r.currency())) validation.fail("Choose EUR, USD or MKD"); project.setCurrency(r.currency()); }
        if (r.countries()!=null) project.setCountries(validation.text(r.countries(),2000));
        if (r.keyAction()!=null) project.setKeyAction(validation.text(r.keyAction(),255));
        if (r.actionType()!=null) project.setActionType(validation.text(r.actionType(),255));
        if (r.website()!=null) project.setWebsite(validation.url(r.website()));
        if (r.topics()!=null) project.setTopics(validation.text(r.topics(),2000));
        if (r.contentJson()!=null) project.setContentJson(validation.blocks(r.contentJson()));
        project.setContentJson(validation.blocks(projectContent.merge(project.getContentJson(), r.background(), r.objectives(), r.implementation())));
        if (r.imageAlt()!=null) project.setImageAlt(validation.text(r.imageAlt(),255));
        if (r.downloadDescription()!=null) project.setDownloadDescription(validation.text(r.downloadDescription(),4000));
        if (project.getTitle()==null || project.getTitle().isBlank() || project.getTitle().length()>255 || project.getBudget()<0) validation.fail("Valid title and nonnegative budget required");
        if (project.getDescription()==null || project.getDescription().isBlank()) validation.fail("Summary is required");
        if (project.getStartDate()==null) validation.fail("Start date is required");
        validation.text(project.getQuickSummary(),4000);
        if(project.getStartDate()!=null && project.getEndDate()!=null && project.getEndDate().isBefore(project.getStartDate())) validation.fail("End date precedes start date");
    }
    private LocalDate projectDate(String value) {
        try { return LocalDate.parse(value); }
        catch (java.time.format.DateTimeParseException e) { validation.fail("Use a valid date in YYYY-MM-DD format"); return null; }
    }
    private ProjectStatus projectStatus(String value) {
        return switch (value.toUpperCase(java.util.Locale.ROOT).replace(" ", "_")) {
            case "ONGOING", "ON_GOING" -> ProjectStatus.ON_GOING;
            case "COMPLETED", "PAST" -> ProjectStatus.PAST;
            default -> throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST, "Select Ongoing or Completed");
        };
    }
    @GetMapping("/")
    List<ProjectResponseDTO> getAllProjects() {
        return projectService.findAll()
                .stream()
                .map(ProjectMapper::toDTO)
                .collect(Collectors.toList());
    }

    @GetMapping(value = "/{title}")
    public Project getProjectByTitle(@PathVariable String title) {
        return projectService.findByName(title);
    }

    @GetMapping("/recent")
    public List<ProjectResponseDTO> getRecentProjects() {
        return projectService.latestProject()
                .stream()
                .map(ProjectMapper::toDTO)
                .collect(Collectors.toList());
    }

    @GetMapping("/get/{uuid}")
    public ResponseEntity<ProjectResponseDTO> getProjectByUuid(@PathVariable UUID uuid) {
        ProjectResponseDTO projectResponseDTO = projectService.findByUuid(uuid);
        return ResponseEntity.ok(projectResponseDTO);
    }

    @org.springframework.transaction.annotation.Transactional(rollbackFor = IOException.class)
    @PutMapping(value = "/{uuid}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProjectResponseDTO> updateProject(
            @PathVariable UUID uuid,
            jakarta.servlet.http.HttpServletRequest request,
            @RequestParam(defaultValue = "false") boolean removeImage,
            @RequestParam(defaultValue = "false") boolean removeLogo,
            @RequestParam(defaultValue = "false") boolean removePdf,
            @RequestParam(defaultValue = "false") boolean clearGrantValue,
            @RequestParam("title") String title,
            @RequestParam(value="budget", defaultValue="0") long budget,
            @RequestParam("description") String description,
            @RequestParam(value="quickSummary", defaultValue="") String quickSummary,
            @RequestParam(value = "startDate", required = false) String startDate, // or LocalDate (recommended)
            @RequestParam(value = "endDate", required = false) String endDate, // or LocalDate (recommended)
            @RequestParam(value = "partners", required = false) List<String> partners,
            @RequestParam(value="status", required=false) String status,
            @RequestParam(value = "image", required = false) MultipartFile imageFile,
            @RequestParam(value = "pdf", required = false) MultipartFile pdfFile,
            @RequestParam(value = "logo", required = false) MultipartFile logo,
            @ModelAttribute com.ece.ece_website.dto.ProjectDetailsRequest detail) throws IOException {

        Project existing = projectService.findEntityByUuid(uuid);

        existing.setTitle(title);
        if (request.getParameter("budget") != null) existing.setBudget(budget);
        existing.setDescription(description);
        if (request.getParameter("quickSummary") != null) existing.setQuickSummary(quickSummary);

        // Missing parameters preserve values; explicit empty fields clear them.
        if (startDate != null) existing.setStartDate(startDate.isBlank() ? null : projectDate(startDate));
        if (endDate != null) existing.setEndDate(endDate.isBlank() ? null : projectDate(endDate));
        if (clearGrantValue) existing.setGrantValue(null);
        // Detach references only: shared or legacy files must not be deleted.
        if (removeImage) existing.setImageFilePath(null);
        if (removeLogo) existing.setLogoFilePath(null);
        if (removePdf) existing.setPdfFilePath(null);

        // Omitted legacy partner names preserve saved data; an explicit empty value clears it.
        if (partners != null) {
            existing.getPartners().clear();
            existing.getPartners().addAll(partners.stream().filter(p -> !p.isBlank()).toList());
        }

        if (status != null && !status.isBlank()) existing.setStatus(projectStatus(status));

        details(existing, detail);
        uploadValidation.check(imageFile, false);
        uploadValidation.check(pdfFile, true);
        uploadValidation.check(logo, false);

        if (imageFile != null && !imageFile.isEmpty()) {
            String imageFileName = validation.upload(imageFile, java.nio.file.Path.of(IMAGE_UPLOAD_DIR), false);
            existing.setImageFilePath(imageFileName);
        }

        if (pdfFile != null && !pdfFile.isEmpty()) {
            String pdfFileName = validation.upload(pdfFile, java.nio.file.Path.of(PDF_UPLOAD_DIR), true);
            existing.setPdfFilePath(pdfFileName);
        }

        if(logo!=null && !logo.isEmpty()) existing.setLogoFilePath(validation.upload(logo, java.nio.file.Path.of(IMAGE_UPLOAD_DIR), false));
        Project updated = projectService.save(existing);
        return ResponseEntity.ok(ProjectMapper.toDTO(updated));
    }

    @DeleteMapping("/{uuid}")
    public ResponseEntity<Void> deleteProject(@PathVariable UUID uuid) {
        projectService.deleteProject(uuid);

        return ResponseEntity.noContent().build();
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ProjectResponseDTO> addProject(
            @RequestParam("title") String title,
            @RequestParam(value="budget", defaultValue="0") long budget,
            @RequestParam("description") String description,
            @RequestParam(value="quickSummary", defaultValue="") String quickSummary,
            @RequestParam(value = "startDate", required = false) String startDate,
            @RequestParam(value = "endDate", required = false) String endDate,
            @RequestParam(value = "partners", required = false) List<String> partners,
            @RequestParam(value = "image", required = false) MultipartFile imageFile,
            @RequestParam(value = "logo", required = false) MultipartFile logo,
            @ModelAttribute com.ece.ece_website.dto.ProjectDetailsRequest detail,
            @RequestParam(value = "pdf", required = false) MultipartFile pdfFile,
            @RequestParam(value = "status", required = false, defaultValue = "ON_GOING") String statusStr)
            throws IOException {

        ProjectStatus status = projectStatus(statusStr);

        Project project = new Project();
        project.setTitle(title);
        project.setBudget(budget);
        project.setDescription(description);
        project.setQuickSummary(quickSummary);
        if (startDate != null && !startDate.isBlank())
            project.setStartDate(projectDate(startDate));
        if (endDate != null && !endDate.isBlank())
            project.setEndDate(projectDate(endDate));

        // ✅ IMPORTANT: mutable list
        project.setPartners(partners != null ? new ArrayList<>(partners) : new ArrayList<>());

        project.setStatus(status);

        details(project, detail);
        uploadValidation.check(imageFile, false);
        uploadValidation.check(pdfFile, true);
        uploadValidation.check(logo, false);
        if (imageFile != null) project.setImageFilePath(validation.upload(imageFile, java.nio.file.Path.of(IMAGE_UPLOAD_DIR), false));
        if (pdfFile != null) project.setPdfFilePath(validation.upload(pdfFile, java.nio.file.Path.of(PDF_UPLOAD_DIR), true));
        if(logo!=null && !logo.isEmpty()) project.setLogoFilePath(validation.upload(logo, java.nio.file.Path.of(IMAGE_UPLOAD_DIR), false));
        Project saved = projectService.save(project);
        return ResponseEntity.ok(ProjectMapper.toDTO(saved));
    }
}
