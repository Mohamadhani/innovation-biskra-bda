package dz.univbiskra.innovation.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ProjectDtos {

    public record CreateProjectRequest(
            @NotBlank @Size(max = 250) String title,
            @NotBlank @Size(min = 10) String description,
            @NotBlank @Size(min = 10) String objectives,
            @NotBlank @Size(max = 120) String domain,
            List<String> keywords,
            @NotNull LocalDate launchDate,
            @NotBlank @Pattern(regexp = "INVENTION|PROTOTYPE|BREVET|PROJET_INNOVANT_LABEL|STARTUP") String type,
            Integer supervisorId,
            @Min(1) @Max(9) Integer trlLevel,
            List<String> techStack,
            Map<String, Object> hardwareSpecs,
            Map<String, Object> softwareSpecs
    ) {}

    public record ProgressUpdateRequest(
            @NotNull @Min(0) @Max(100) Integer progressPercent,
            @NotBlank @Size(min = 10) String summary,
            List<String> achievements,
            List<String> blockers,
            String nextSteps
    ) {}

    public record DecisionRequest(
            @NotBlank @Pattern(regexp = "VALIDE|REJETE") String decision,
            @Size(max = 1000) String motif
    ) {}
}
