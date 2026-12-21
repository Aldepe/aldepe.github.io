package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.application.code.port.RepositoryDescriptions;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/**
 * Reads repository descriptions from a JSON file like:
 * <pre>{ "workout-api": { "en": "...", "ca": "...", "es": "..." } }</pre>
 * The file is read on every call. It is small and it is only used when the site is built.
 */
public class JsonFileRepositoryDescriptions implements RepositoryDescriptions {

    private static final Logger log = LoggerFactory.getLogger(JsonFileRepositoryDescriptions.class);
    private static final TypeReference<Map<String, Map<String, String>>> FORMAT = new TypeReference<>() {
    };

    private final Path file;
    private final ObjectMapper objectMapper;

    public JsonFileRepositoryDescriptions(Path file, ObjectMapper objectMapper) {
        this.file = Objects.requireNonNull(file);
        this.objectMapper = Objects.requireNonNull(objectMapper);
    }

    @Override
    public Optional<String> describe(String repositoryName, ContentLanguage language) {
        return Optional.ofNullable(readAll().getOrDefault(repositoryName, Map.of()).get(language.code()))
                .filter(text -> !text.isBlank());
    }

    // Without the file, or with a broken one, GitHub's own descriptions are used.
    private Map<String, Map<String, String>> readAll() {
        if (!Files.exists(file)) {
            return Map.of();
        }
        try {
            return objectMapper.readValue(file.toFile(), FORMAT);
        } catch (JacksonException e) {
            log.warn("Could not read repository descriptions from {}: {}", file, e.getOriginalMessage());
            return Map.of();
        }
    }
}
