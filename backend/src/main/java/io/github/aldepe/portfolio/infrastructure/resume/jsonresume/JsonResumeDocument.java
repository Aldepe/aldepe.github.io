package io.github.aldepe.portfolio.infrastructure.resume.jsonresume;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.util.List;

/**
 * The parts of the JSON Resume format (https://jsonresume.org/schema) that the site uses.
 * Unknown fields are ignored, so the file can hold more than this.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
record JsonResumeDocument(
        Basics basics,
        List<Work> work,
        List<Education> education,
        List<Skill> skills,
        List<Language> languages,
        List<Project> projects) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Basics(
            String name,
            String label,
            String email,
            String url,
            String summary,
            Location location,
            List<Profile> profiles) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Location(String city, String countryCode) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Profile(String network, String username, String url) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Work(
            String name,
            String position,
            String description,
            String startDate,
            String endDate,
            List<String> highlights) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Education(String institution, String area, String studyType, String startDate, String endDate) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Skill(String name, String level, List<String> keywords) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Language(String language, String fluency) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    record Project(String name, String description, String url, List<String> keywords) {
    }
}
