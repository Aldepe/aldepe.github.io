package io.github.aldepe.portfolio.infrastructure.github;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
import io.github.aldepe.portfolio.domain.code.ContributionDay;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Reads my public repositories from GitHub.
 */
public class GitHubCodeHostingSource implements CodeHostingSource {

    private final GitHubApi api;
    private final String username;
    private final boolean hasToken;

    public GitHubCodeHostingSource(GitHubApi api, String username, boolean hasToken) {
        this.api = Objects.requireNonNull(api);
        this.username = Objects.requireNonNull(username);
        this.hasToken = hasToken;
    }

    @Override
    public List<CodeRepository> publicRepositories() {
        return api.repositories(username).stream().map(this::toDomain).toList();
    }

    @Override
    public Map<String, Long> languagesOf(String repositoryName) {
        Map<String, Long> languages = api.languages(username, repositoryName);
        return languages == null ? Map.of() : languages;
    }

    @Override
    public List<CodeCommit> recentCommits(int limit) {
        GitHubCommitSearchJson result = api.searchCommits("author:" + username, limit);
        if (result == null || result.items() == null) {
            return List.of();
        }
        return result.items().stream()
                .filter(item -> item.repository() != null && !item.repository().privateRepository())
                .map(item -> new CodeCommit(
                        item.repository().name(),
                        item.commit().message(),
                        URI.create(item.htmlUrl()),
                        item.commit().author().date().toInstant()))
                .toList();
    }

    /**
     * GitHub only gives the calendar through GraphQL, and GraphQL needs a token.
     * Without one the calendar is simply not available.
     */
    @Override
    public Optional<ContributionCalendar> contributionCalendar() {
        if (!hasToken) {
            return Optional.empty();
        }
        GitHubCalendarJson answer = api.contributionCalendar(GitHubGraphQlRequest.contributionCalendar(username));
        if (answer == null || answer.errors() != null && !answer.errors().isEmpty() || answer.data() == null
                || answer.data().user() == null) {
            throw new IllegalStateException("GitHub GraphQL did not return a calendar: "
                    + (answer == null ? "empty answer" : answer.errors()));
        }
        List<ContributionDay> days = answer.data().user().contributionsCollection().contributionCalendar().weeks()
                .stream()
                .flatMap(week -> week.contributionDays().stream())
                .map(day -> new ContributionDay(day.date(), day.contributionCount()))
                .toList();
        return Optional.of(new ContributionCalendar(days));
    }

    private CodeRepository toDomain(GitHubRepositoryJson json) {
        return new CodeRepository(
                json.name(),
                json.description(),
                URI.create(json.htmlUrl()),
                json.language(),
                json.stars(),
                json.forks(),
                json.pushedAt(),
                json.topics(),
                json.fork(),
                json.archived());
    }
}
