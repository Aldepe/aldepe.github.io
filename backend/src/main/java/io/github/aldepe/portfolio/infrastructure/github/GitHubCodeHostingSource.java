package io.github.aldepe.portfolio.infrastructure.github;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeCommit;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import io.github.aldepe.portfolio.domain.code.ContributionCalendar;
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

    public GitHubCodeHostingSource(GitHubApi api, String username) {
        this.api = Objects.requireNonNull(api);
        this.username = Objects.requireNonNull(username);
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
     * Not available yet, see the next step.
     */
    @Override
    public Optional<ContributionCalendar> contributionCalendar() {
        return Optional.empty();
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
