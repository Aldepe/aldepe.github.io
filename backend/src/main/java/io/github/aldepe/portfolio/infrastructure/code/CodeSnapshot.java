package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * The last data that was read successfully from the code host.
 * The calendar is null until it has been read once.
 */
public record CodeSnapshot(
        Instant updatedAt,
        List<CodeRepository> repositories,
        Map<String, Map<String, Long>> languages,
        List<CodeCommit> commits,
        ContributionCalendar calendar) {

    public CodeSnapshot {
        repositories = repositories == null ? List.of() : List.copyOf(repositories);
        languages = languages == null ? Map.of() : Map.copyOf(languages);
        commits = commits == null ? List.of() : List.copyOf(commits);
    }

    public static CodeSnapshot empty() {
        return new CodeSnapshot(null, List.of(), Map.of(), List.of(), null);
    }

    boolean hasData() {
        return updatedAt != null;
    }

    CodeSnapshot withRepositories(List<CodeRepository> fresh, Instant now) {
        return new CodeSnapshot(now, fresh, languages, commits, calendar);
    }

    CodeSnapshot withLanguages(String repositoryName, Map<String, Long> fresh, Instant now) {
        Map<String, Map<String, Long>> updated = new HashMap<>(languages);
        updated.put(repositoryName, fresh);
        return new CodeSnapshot(now, repositories, updated, commits, calendar);
    }

    CodeSnapshot withCommits(List<CodeCommit> fresh, Instant now) {
        return new CodeSnapshot(now, repositories, languages, fresh, calendar);
    }

    CodeSnapshot withCalendar(ContributionCalendar fresh, Instant now) {
        return new CodeSnapshot(now, repositories, languages, commits, fresh);
    }
}
