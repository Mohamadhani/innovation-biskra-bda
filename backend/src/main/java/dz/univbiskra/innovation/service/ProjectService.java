package dz.univbiskra.innovation.service;

import dz.univbiskra.innovation.document.ProgressReport;
import dz.univbiskra.innovation.document.ProjectTechnicalSpec;
import dz.univbiskra.innovation.dto.ProjectDtos.*;
import dz.univbiskra.innovation.repository.ProgressReportRepository;
import dz.univbiskra.innovation.repository.ProjectSpecRepository;
import dz.univbiskra.innovation.security.JwtAuthFilter.AuthPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.Array;
import java.sql.Connection;
import java.time.Instant;
import java.util.*;

@Service
public class ProjectService {

    private static final Logger log = LoggerFactory.getLogger(ProjectService.class);

    private final JdbcTemplate jdbc;
    private final ProjectSpecRepository specRepo;
    private final ProgressReportRepository reportRepo;

    public ProjectService(
            JdbcTemplate jdbc,
            ProjectSpecRepository specRepo,
            ProgressReportRepository reportRepo
    ) {
        this.jdbc = jdbc;
        this.specRepo = specRepo;
        this.reportRepo = reportRepo;
    }

    public List<Map<String, Object>> listProjects(
            AuthPrincipal principal,
            Integer facultyId,
            String domain,
            String type,
            String status,
            String search
    ) {
        StringBuilder sql = new StringBuilder(
                """
                SELECT p.project_id, p.title, p.domain, p.type::TEXT AS type, p.status::TEXT AS status,
                       p.progress_percent, p.launch_date, p.faculty_id, f.short_name AS faculty_short_name,
                       u.first_name || ' ' || u.last_name AS porteur_nom, p.mongo_synced
                FROM projects p
                JOIN users u ON u.id = p.owner_id
                JOIN faculties f ON f.id = p.faculty_id
                WHERE 1=1
                """
        );
        List<Object> params = new ArrayList<>();

        // Contrôle d'accès : un utilisateur normal ne voit que ses projets ou ceux dont il est membre
        if (!"ADMIN".equals(principal.role())) {
            sql.append(" AND (p.owner_id = ? OR EXISTS (SELECT 1 FROM project_members pm WHERE pm.project_pk = p.id AND pm.user_id = ?))");
            params.add(principal.userId());
            params.add(principal.userId());
        }
        if (facultyId != null) {
            sql.append(" AND p.faculty_id = ?");
            params.add(facultyId);
        }
        if (domain != null && !domain.isBlank()) {
            sql.append(" AND p.domain = ?");
            params.add(domain.trim());
        }
        if (type != null && !type.isBlank()) {
            sql.append(" AND p.type = ?::project_type");
            params.add(type.trim());
        }
        if (status != null && !status.isBlank()) {
            sql.append(" AND p.status = ?::project_status");
            params.add(status.trim());
        }
        if (search != null && !search.isBlank()) {
            sql.append(" AND (LOWER(p.title) LIKE LOWER(?) OR LOWER(p.project_id) LIKE LOWER(?))");
            String like = "%" + search.trim() + "%";
            params.add(like);
            params.add(like);
        }

        sql.append(" ORDER BY p.created_at DESC");
        return jdbc.queryForList(sql.toString(), params.toArray());
    }

    public Map<String, Object> getProjectDetails(AuthPrincipal principal, String projectId) {
        Map<String, Object> project;
        try {
            project = jdbc.queryForMap(
                    """
                    SELECT p.id, p.project_id, p.owner_id, p.title, p.description, p.objectives,
                           p.domain, array_to_string(p.keywords, ', ') AS keywords, p.launch_date, p.type::TEXT AS type,
                           p.status::TEXT AS status, p.progress_percent, p.is_confidential,
                           p.rejection_reason, p.mongo_synced, f.name AS faculty_name,
                           u.first_name || ' ' || u.last_name AS porteur_nom
                    FROM projects p
                    JOIN users u ON u.id = p.owner_id
                    JOIN faculties f ON f.id = p.faculty_id
                    WHERE p.project_id = ?
                    """,
                    projectId
            );
        } catch (EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Projet introuvable : " + projectId);
        }

        int ownerId = ((Number) project.get("owner_id")).intValue();
        int projectPk = ((Number) project.get("id")).intValue();

        if (!"ADMIN".equals(principal.role()) && ownerId != principal.userId()) {
            Integer isMember = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM project_members WHERE project_pk = ? AND user_id = ?",
                    Integer.class, projectPk, principal.userId()
            );
            if (isMember == null || isMember == 0) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès refusé à ce projet.");
            }
        }

        List<Map<String, Object>> patents = jdbc.queryForList(
                "SELECT id, title, filing_number, filing_date, organization, inventors_summary, status::TEXT AS status FROM patents WHERE project_pk = ? ORDER BY created_at DESC",
                projectPk
        );
        List<Map<String, Object>> startups = jdbc.queryForList(
                "SELECT id, name, sector, creation_date, legal_status, label_name, support_structure, products_or_services, partners FROM startups_labels WHERE project_pk = ?",
                projectPk
        );
        List<Map<String, Object>> members = jdbc.queryForList(
                """
                SELECT u.id, u.first_name || ' ' || u.last_name AS full_name, u.email, pm.member_role::TEXT AS role
                FROM project_members pm JOIN users u ON u.id = pm.user_id
                WHERE pm.project_pk = ?
                """,
                projectPk
        );

        Map<String, Object> result = new LinkedHashMap<>(project);
        result.remove("id");
        result.put("members", members);
        result.put("patents", patents);
        result.put("startupsLabels", startups);
        result.put("technicalSpecs", specRepo.findByProjectId(projectId).orElse(null));
        result.put("progressReports", reportRepo.findByProjectIdOrderByReportDateDesc(projectId));
        return result;
    }

    @Transactional
    public Map<String, Object> createProject(AuthPrincipal principal, CreateProjectRequest req) {
        Integer facultyId = jdbc.queryForObject(
                "SELECT faculty_id FROM users WHERE id = ?",
                Integer.class, principal.userId()
        );
        Integer seq = jdbc.queryForObject("SELECT nextval('project_code_seq')", Integer.class);
        String code = String.format("PRJ-%d-%03d", req.launchDate().getYear(), seq);

        // 1. Insertion PostgreSQL (source de vérité) avec mongo_synced = FALSE
        String[] kwArray = (req.keywords() == null ? List.<String>of() : req.keywords()).toArray(new String[0]);
        Integer projectPk = jdbc.query(
                con -> {
                    var ps = con.prepareStatement(
                            """
                            INSERT INTO projects (
                                project_id, owner_id, supervisor_id, faculty_id,
                                title, description, objectives, domain, keywords,
                                launch_date, type, status, progress_percent, mongo_synced
                            )
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?::project_type, 'SOUMIS'::project_status, 10, FALSE)
                            RETURNING id
                            """
                    );
                    ps.setString(1, code);
                    ps.setInt(2, principal.userId());
                    if (req.supervisorId() != null) ps.setInt(3, req.supervisorId());
                    else ps.setNull(3, java.sql.Types.INTEGER);
                    ps.setInt(4, facultyId);
                    ps.setString(5, req.title().trim());
                    ps.setString(6, req.description().trim());
                    ps.setString(7, req.objectives().trim());
                    ps.setString(8, req.domain().trim());
                    Array sqlArr = con.createArrayOf("text", kwArray);
                    ps.setArray(9, sqlArr);
                    ps.setDate(10, java.sql.Date.valueOf(req.launchDate()));
                    ps.setString(11, req.type());
                    return ps;
                },
                (rs, rowNum) -> rs.getInt(1)
        ).stream().findFirst().orElseThrow();

        jdbc.update(
                "INSERT INTO project_members (project_pk, user_id, member_role) VALUES (?, ?, 'PORTEUR'::member_role)",
                projectPk, principal.userId()
        );

        // 2. Synchronisation MongoDB (avec gestion propre d'échec partiel)
        boolean synced = false;
        try {
            ProjectTechnicalSpec spec = new ProjectTechnicalSpec();
            spec.setProjectId(code);
            spec.setDomain(req.domain().trim());
            spec.setTrlLevel(req.trlLevel() == null ? 3 : req.trlLevel());
            spec.setTechStack(req.techStack() == null || req.techStack().isEmpty() ? List.of("Non précisé") : req.techStack());
            spec.setHardwareSpecs(req.hardwareSpecs());
            spec.setSoftwareSpecs(req.softwareSpecs());
            spec.setMilestones(List.of());
            spec.setTags(req.keywords() == null ? List.of() : req.keywords());
            spec.setUpdatedAt(Instant.now());
            specRepo.save(spec);

            jdbc.update("UPDATE projects SET mongo_synced = TRUE WHERE id = ?", projectPk);
            synced = true;
        } catch (Exception ex) {
            log.error("Échec partiel MongoDB pour le projet {} : {}", code, ex.getMessage());
        }

        return Map.of("projectId", code, "status", "SOUMIS", "mongoSynced", synced);
    }

    public Map<String, Object> addProgressReport(AuthPrincipal principal, String projectId, ProgressUpdateRequest req) {
        Map<String, Object> proj = getProjectDetails(principal, projectId); // vérifie les droits
        if (proj == null) throw new ResponseStatusException(HttpStatus.NOT_FOUND);

        ProgressReport report = new ProgressReport();
        report.setProjectId(projectId);
        report.setAuthorEmail(principal.email());
        report.setReportDate(Instant.now());
        report.setProgressPercent(req.progressPercent());
        report.setSummary(req.summary().trim());
        report.setAchievements(req.achievements() == null ? List.of() : req.achievements());
        report.setBlockers(req.blockers() == null ? List.of() : req.blockers());
        report.setNextSteps(req.nextSteps());
        reportRepo.save(report);

        jdbc.update(
                "UPDATE projects SET progress_percent = ? WHERE project_id = ?",
                req.progressPercent(), projectId
        );

        return Map.of("projectId", projectId, "progressPercent", req.progressPercent(), "reportSaved", true);
    }

    @Transactional
    public Map<String, Object> decideProject(AuthPrincipal admin, String projectId, DecisionRequest req) {
        if (!"ADMIN".equals(admin.role())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Réservé aux administrateurs.");
        }
        if ("REJETE".equals(req.decision()) && (req.motif() == null || req.motif().trim().length() < 5)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Un motif d'au moins 5 caractères est obligatoire pour rejeter un projet.");
        }

        List<String> current = jdbc.queryForList(
                "SELECT status::TEXT FROM projects WHERE project_id = ?", String.class, projectId);
        if (current.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Projet introuvable.");
        }
        if (!List.of("SOUMIS", "EN_EVALUATION").contains(current.get(0))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce projet a déjà été traité.");
        }

        return jdbc.queryForMap(
                "SELECT out_project_id AS project_id, out_new_status::TEXT AS new_status, out_decided_at AS decided_at FROM fn_decide_project(?, ?, ?::validation_decision, ?)",
                projectId, admin.userId(), req.decision(), req.motif()
        );
    }

    public String exportProjectsCsv() {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM v_project_summary ORDER BY launch_date DESC");
        StringBuilder sb = new StringBuilder();
        sb.append("project_id,title,type,domain,status,progress_percent,launch_date,porteur_nom,faculty_short_name,nb_brevets,nb_startups_labels\n");
        for (Map<String, Object> r : rows) {
            sb.append(csv(r.get("project_id"))).append(',')
              .append(csv(r.get("title"))).append(',')
              .append(csv(r.get("type"))).append(',')
              .append(csv(r.get("domain"))).append(',')
              .append(csv(r.get("status"))).append(',')
              .append(csv(r.get("progress_percent"))).append(',')
              .append(csv(r.get("launch_date"))).append(',')
              .append(csv(r.get("porteur_nom"))).append(',')
              .append(csv(r.get("faculty_short_name"))).append(',')
              .append(csv(r.get("nb_brevets"))).append(',')
              .append(csv(r.get("nb_startups_labels"))).append('\n');
        }
        return sb.toString();
    }

    private String csv(Object v) {
        if (v == null) return "";
        String s = v.toString().replace("\"", "\"\"");
        return "\"" + s + "\"";
    }
}
