package dz.univbiskra.innovation.controller;

import dz.univbiskra.innovation.service.ProjectService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final JdbcTemplate jdbc;
    private final ProjectService projectService;

    public AdminController(JdbcTemplate jdbc, ProjectService projectService) {
        this.jdbc = jdbc;
        this.projectService = projectService;
    }

    @GetMapping("/audit-logs")
    public List<Map<String, Object>> auditLogs() {
        return jdbc.queryForList(
                """
                SELECT id, project_id, action, old_status, new_status, details, created_at
                FROM audit_logs
                ORDER BY created_at DESC
                LIMIT 100
                """
        );
    }

    @GetMapping("/validations")
    public List<Map<String, Object>> validations() {
        return jdbc.queryForList(
                """
                SELECT v.id, p.project_id, u.first_name || ' ' || u.last_name AS admin_name,
                       v.decision::TEXT AS decision, v.motif, v.decided_at
                FROM validations v
                JOIN projects p ON p.id = v.project_pk
                JOIN users u ON u.id = v.admin_id
                ORDER BY v.decided_at DESC
                LIMIT 100
                """
        );
    }

    @GetMapping("/export/csv")
    public ResponseEntity<byte[]> exportCsv() {
        byte[] csvBytes = projectService.exportProjectsCsv().getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"projets_innovation_biskra.csv\"")
                .contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
                .body(csvBytes);
    }
}
