package io.github.aldepe.portfolio.infrastructure.web.resume;

import io.github.aldepe.portfolio.domain.resume.SkillLevel;
import java.util.List;

/**
 * JSON shape of the CV returned by the API. Kept apart from the domain model
 * so the domain can change without breaking the clients.
 */
public record ResumeResponse(
        BasicsResponse basics,
        List<WorkResponse> work,
        List<EducationResponse> education,
        List<SkillGroupResponse> skills,
        List<LanguageResponse> languages,
        List<ProjectResponse> projects) {

    public record BasicsResponse(
            String name,
            String headline,
            String email,
            String website,
            String summary,
            String city,
            String countryCode,
            List<ProfileResponse> profiles) {
    }

    public record ProfileResponse(String network, String username, String url) {
    }

    /**
     * Dates are "2023" or "2023-06". A missing end means the period is still going on.
     */
    public record PeriodResponse(String start, String end, boolean current) {
    }

    public record WorkResponse(
            String company,
            String position,
            String context,
            PeriodResponse period,
            List<String> highlights) {
    }

    public record EducationResponse(String institution, String area, String studyType, PeriodResponse period) {
    }

    public record SkillGroupResponse(String name, SkillLevel level, List<String> keywords) {
    }

    public record LanguageResponse(String language, String fluency) {
    }

    public record ProjectResponse(String name, String description, String url, List<String> keywords) {
    }
}
