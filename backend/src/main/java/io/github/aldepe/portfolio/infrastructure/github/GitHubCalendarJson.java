package io.github.aldepe.portfolio.infrastructure.github;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import java.time.LocalDate;
import java.util.List;

/**
 * Answer of the contribution calendar GraphQL query.
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GitHubCalendarJson(Data data, List<Error> errors) {

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Data(User user) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record User(ContributionsCollection contributionsCollection) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ContributionsCollection(ContributionCalendar contributionCalendar) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ContributionCalendar(List<Week> weeks) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Week(List<Day> contributionDays) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Day(LocalDate date, int contributionCount) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Error(String message) {
    }
}
