package io.github.aldepe.portfolio.infrastructure.web.code;

import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.time.Instant;
import java.util.List;

public record RepositoryResponse(
        String name,
        String description,
        String url,
        String language,
        int stars,
        int forks,
        Instant lastPush,
        List<String> topics) {

    static RepositoryResponse from(CodeRepository repository) {
        return new RepositoryResponse(
                repository.name(),
                repository.description(),
                repository.url().toString(),
                repository.mainLanguage(),
                repository.stars(),
                repository.forks(),
                repository.lastPush(),
                repository.topics());
    }
}
