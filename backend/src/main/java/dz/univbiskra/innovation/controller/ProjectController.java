package dz.univbiskra.innovation.controller;

import dz.univbiskra.innovation.dto.ProjectDtos.*;
import dz.univbiskra.innovation.security.JwtAuthFilter.AuthPrincipal;
import dz.univbiskra.innovation.service.ProjectService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/projects")
public class ProjectController {

    private final ProjectService projectService;

    public ProjectController(ProjectService projectService) {
        this.projectService = projectService;
    }

    @GetMapping
    public List<Map<String, Object>> list(
            @AuthenticationPrincipal AuthPrincipal principal,
            @RequestParam(required = false) Integer facultyId,
            @RequestParam(required = false) String domain,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search
    ) {
        return projectService.listProjects(principal, facultyId, domain, type, status, search);
    }

    @GetMapping("/{projectId}")
    public Map<String, Object> details(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable String projectId
    ) {
        return projectService.getProjectDetails(principal, projectId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> create(
            @AuthenticationPrincipal AuthPrincipal principal,
            @Valid @RequestBody CreateProjectRequest req
    ) {
        return projectService.createProject(principal, req);
    }

    @PostMapping("/{projectId}/progress")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> addProgress(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable String projectId,
            @Valid @RequestBody ProgressUpdateRequest req
    ) {
        return projectService.addProgressReport(principal, projectId, req);
    }

    @PatchMapping("/{projectId}/status")
    public Map<String, Object> decide(
            @AuthenticationPrincipal AuthPrincipal principal,
            @PathVariable String projectId,
            @Valid @RequestBody DecisionRequest req
    ) {
        return projectService.decideProject(principal, projectId, req);
    }
}
