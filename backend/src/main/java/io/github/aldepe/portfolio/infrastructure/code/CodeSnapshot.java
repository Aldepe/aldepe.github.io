package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * The last data that was read successfully from the code host.
 */
public record CodeSnapshot(
        Instant updatedAt,
        List<CodeRepository> repositories,
        Map<String, Map<String, Long>> languages) {

    public CodeSnapshot {
        repositories = repositories == null ? List.of() : List.copyOf(repositories);
        languages = languages == null ? Map.of() : Map.copyOf(languages);
    }

    public static CodeSnapshot empty() {
        return new CodeSnapshot(null, List.of(), Map.of());
    }

    CodeSnapshot withRepositories(List<CodeRepository> fresh, Instant now) {
        return new CodeSnapshot(now, fresh, languages);
    }

    CodeSnapshot withLanguages(String repositoryName, Map<String, Long> fresh, Instant now) {
        Map<String, Map<String, Long>> updated = new HashMap<>(languages);
        updated.put(repositoryName, fresh);
        return new CodeSnapshot(now, repositories, updated);
    }
}
