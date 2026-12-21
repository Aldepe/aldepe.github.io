package io.github.aldepe.portfolio.domain.code;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

/**
 * A public code repository of mine.
 */
public record CodeRepository(
        String name,
        String description,
        URI url,
        String mainLanguage,
        int stars,
        int forks,
        Instant lastPush,
        List<String> topics,
        boolean fork,
        boolean archived) {

    public CodeRepository {
        Objects.requireNonNull(name, "name is required");
        Objects.requireNonNull(url, "url is required");
        topics = topics == null ? List.of() : List.copyOf(topics);
    }

    public CodeRepository withDescription(String newDescription) {
        return new CodeRepository(name, newDescription, url, mainLanguage, stars, forks, lastPush, topics, fork, archived);
    }

    /**
     * Forks and archived repositories are not my current work.
     */
    public boolean isOwnActiveWork() {
        return !fork && !archived;
    }
}
