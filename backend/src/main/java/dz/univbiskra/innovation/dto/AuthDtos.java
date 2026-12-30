package dz.univbiskra.innovation.dto;

import jakarta.validation.constraints.*;

public final class AuthDtos {

    public record RegisterRequest(
            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
            @NotBlank @Email @Size(max = 180) String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @Size(max = 30) String phone,
            @NotBlank @Pattern(regexp = "ETUDIANT|DOCTORANT|CHERCHEUR") String status,
            @NotNull @Min(1) Integer facultyId,
            Integer departmentId,
            @NotBlank @Size(max = 150) String specialty,
            @NotBlank @Size(max = 100) String levelOrGrade,
            Integer laboratoryId
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record AuthResponse(
            String token,
            int userId,
            String fullName,
            String email,
            String role,
            String status
    ) {}

    public record UpdateProfileRequest(
            @NotBlank @Size(max = 100) String firstName,
            @NotBlank @Size(max = 100) String lastName,
            @Size(max = 30) String phone,
            @NotBlank @Size(max = 150) String specialty,
            @NotBlank @Size(max = 100) String levelOrGrade,
            Integer laboratoryId
    ) {}
}
