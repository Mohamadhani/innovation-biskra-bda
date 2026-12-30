package dz.univbiskra.innovation.service;

import dz.univbiskra.innovation.dto.AuthDtos.*;
import dz.univbiskra.innovation.security.JwtService;
import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@Service
public class AuthService {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(JdbcTemplate jdbc, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest req) {
        Integer existing = jdbc.queryForObject(
                "SELECT COUNT(*) FROM users WHERE LOWER(email) = LOWER(?)",
                Integer.class,
                req.email()
        );
        if (existing != null && existing > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Un compte existe déjà avec cet email.");
        }

        String hash = passwordEncoder.encode(req.password());
        Integer id = jdbc.queryForObject(
                """
                INSERT INTO users (
                    first_name, last_name, email, password_hash, phone,
                    role, status, faculty_id, department_id, specialty, level_or_grade, laboratory_id
                )
                VALUES (?, ?, LOWER(?), ?, ?, 'USER'::user_role, ?::user_status, ?, ?, ?, ?, ?)
                RETURNING id
                """,
                Integer.class,
                req.firstName().trim(),
                req.lastName().trim(),
                req.email().trim(),
                hash,
                req.phone(),
                req.status(),
                req.facultyId(),
                req.departmentId(),
                req.specialty().trim(),
                req.levelOrGrade().trim(),
                req.laboratoryId()
        );

        String token = jwtService.generateToken(id, req.email().toLowerCase(), "USER");
        return new AuthResponse(token, id, req.firstName() + " " + req.lastName(), req.email().toLowerCase(), "USER", req.status());
    }

    public AuthResponse login(LoginRequest req) {
        Map<String, Object> user;
        try {
            user = jdbc.queryForMap(
                    """
                    SELECT id, first_name, last_name, email, password_hash, role::TEXT AS role,
                           status::TEXT AS status, is_active
                    FROM users
                    WHERE LOWER(email) = LOWER(?)
                    """,
                    req.email().trim()
            );
        } catch (EmptyResultDataAccessException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants invalides.");
        }

        if (!Boolean.TRUE.equals(user.get("is_active"))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Compte désactivé.");
        }

        String hash = (String) user.get("password_hash");
        if (!passwordEncoder.matches(req.password(), hash)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Identifiants invalides.");
        }

        int id = ((Number) user.get("id")).intValue();
        String email = (String) user.get("email");
        String role = (String) user.get("role");
        String status = (String) user.get("status");
        String fullName = user.get("first_name") + " " + user.get("last_name");

        String token = jwtService.generateToken(id, email, role);
        return new AuthResponse(token, id, fullName, email, role, status);
    }

    public Map<String, Object> getProfile(int userId) {
        return jdbc.queryForMap(
                """
                SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.role::TEXT AS role,
                       u.status::TEXT AS status, u.faculty_id, f.name AS faculty_name,
                       u.department_id, u.specialty, u.level_or_grade, u.laboratory_id
                FROM users u
                JOIN faculties f ON f.id = u.faculty_id
                WHERE u.id = ?
                """,
                userId
        );
    }

    public Map<String, Object> updateProfile(int userId, UpdateProfileRequest req) {
        jdbc.update(
                """
                UPDATE users
                SET first_name = ?, last_name = ?, phone = ?, specialty = ?, level_or_grade = ?, laboratory_id = ?
                WHERE id = ?
                """,
                req.firstName().trim(),
                req.lastName().trim(),
                req.phone(),
                req.specialty().trim(),
                req.levelOrGrade().trim(),
                req.laboratoryId(),
                userId
        );
        return getProfile(userId);
    }
}
