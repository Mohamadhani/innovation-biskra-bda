package dz.univbiskra.innovation.service;

import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.*;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.*;

@Service
public class StatisticsService {

    private final JdbcTemplate jdbc;
    private final MongoTemplate mongoTemplate;

    public StatisticsService(JdbcTemplate jdbc, MongoTemplate mongoTemplate) {
        this.jdbc = jdbc;
        this.mongoTemplate = mongoTemplate;
    }

    public Map<String, Object> getDashboardStatistics() {
        Map<String, Object> kpis = jdbc.queryForMap("SELECT * FROM v_dashboard_kpis");
        List<Map<String, Object>> facultyRanking = jdbc.queryForList("SELECT * FROM v_faculty_ranking ORDER BY rang ASC");

        List<Map<String, Object>> annualEvolution = jdbc.queryForList(
                """
                SELECT
                    EXTRACT(YEAR FROM p.launch_date)::INT AS annee,
                    COUNT(*) AS projets,
                    COUNT(DISTINCT pt.id) FILTER (WHERE pt.status IN ('DEPOSE','EN_EVALUATION','DELIVRE')) AS brevets
                FROM projects p
                LEFT JOIN patents pt ON pt.project_pk = p.id
                GROUP BY EXTRACT(YEAR FROM p.launch_date)
                ORDER BY annee ASC
                """
        );

        List<Map<String, Object>> byDomain = jdbc.queryForList(
                "SELECT domain, COUNT(*) AS total FROM projects GROUP BY domain ORDER BY total DESC"
        );

        List<Map<String, Object>> byStatus = jdbc.queryForList(
                "SELECT status::TEXT AS status, COUNT(*) AS total FROM projects GROUP BY status ORDER BY total DESC"
        );

        // Pipeline MongoDB : TRL moyen par domaine
        Aggregation agg = newAggregation(
                group("domain")
                        .count().as("nbProjets")
                        .avg("trlLevel").as("trlMoyen"),
                project("nbProjets", "trlMoyen").and("_id").as("domaine"),
                sort(Sort.Direction.DESC, "trlMoyen")
        );
        List<Document> trlByDomain = mongoTemplate
                .aggregate(agg, "project_technical_specs", Document.class)
                .getMappedResults();

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("kpis", kpis);
        out.put("facultyRanking", facultyRanking);
        out.put("annualEvolution", annualEvolution);
        out.put("byDomain", byDomain);
        out.put("byStatus", byStatus);
        out.put("trlByDomainMongo", trlByDomain);
        return out;
    }
}
