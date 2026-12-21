package io.github.aldepe.portfolio.infrastructure.github;

import io.github.aldepe.portfolio.application.code.port.CodeHostingSource;
import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Objects;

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
