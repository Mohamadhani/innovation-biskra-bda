package dz.univbiskra.innovation.document;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@Document(collection = "project_technical_specs")
public class ProjectTechnicalSpec {

    @Id
    private String id;

    @Indexed(unique = true)
    private String projectId;

    private String domain;
    private int trlLevel;
    private List<String> techStack;
    private Map<String, Object> hardwareSpecs;
    private Map<String, Object> softwareSpecs;
    private List<Map<String, Object>> milestones;
    private List<String> tags;
    private Instant updatedAt;

    public String getId() { return id; }
    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }
    public String getDomain() { return domain; }
    public void setDomain(String domain) { this.domain = domain; }
    public int getTrlLevel() { return trlLevel; }
    public void setTrlLevel(int trlLevel) { this.trlLevel = trlLevel; }
    public List<String> getTechStack() { return techStack; }
    public void setTechStack(List<String> techStack) { this.techStack = techStack; }
    public Map<String, Object> getHardwareSpecs() { return hardwareSpecs; }
    public void setHardwareSpecs(Map<String, Object> hardwareSpecs) { this.hardwareSpecs = hardwareSpecs; }
    public Map<String, Object> getSoftwareSpecs() { return softwareSpecs; }
    public void setSoftwareSpecs(Map<String, Object> softwareSpecs) { this.softwareSpecs = softwareSpecs; }
    public List<Map<String, Object>> getMilestones() { return milestones; }
    public void setMilestones(List<Map<String, Object>> milestones) { this.milestones = milestones; }
    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
