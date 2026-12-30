package dz.univbiskra.innovation.repository;

import dz.univbiskra.innovation.document.ProgressReport;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface ProgressReportRepository extends MongoRepository<ProgressReport, String> {
    List<ProgressReport> findByProjectIdOrderByReportDateDesc(String projectId);
}
