package dz.univbiskra.innovation.repository;

import dz.univbiskra.innovation.document.ProjectTechnicalSpec;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.Optional;

public interface ProjectSpecRepository extends MongoRepository<ProjectTechnicalSpec, String> {
    Optional<ProjectTechnicalSpec> findByProjectId(String projectId);
}
