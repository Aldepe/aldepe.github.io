package io.github.aldepe.portfolio.infrastructure.code;

import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * Saves the snapshot as a JSON file. A broken or missing file is treated as
 * "no snapshot": losing the copy is better than stopping the app.
 */
public class JsonFileCodeSnapshotStore implements CodeSnapshotStore {

    private static final Logger log = LoggerFactory.getLogger(JsonFileCodeSnapshotStore.class);

    private final Path file;
    private final ObjectMapper objectMapper;

    public JsonFileCodeSnapshotStore(Path file, ObjectMapper objectMapper) {
        this.file = file;
        this.objectMapper = objectMapper;
    }

    @Override
    public Optional<CodeSnapshot> load() {
        if (!Files.exists(file)) {
            return Optional.empty();
        }
        try {
            return Optional.of(objectMapper.readValue(file.toFile(), SnapshotJson.class).toSnapshot());
        } catch (JacksonException | IllegalArgumentException | NullPointerException e) {
            log.warn("Ignoring unreadable snapshot {}: {}", file, e.getMessage());
            return Optional.empty();
        }
    }

    @Override
    public void save(CodeSnapshot snapshot) {
        try {
            Files.createDirectories(file.toAbsolutePath().getParent());
            Path temp = file.resolveSibling(file.getFileName() + ".tmp");
            objectMapper.writeValue(temp.toFile(), SnapshotJson.from(snapshot));
            // Write to a temp file first so a crash never leaves half a snapshot.
            Files.move(temp, file, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException | JacksonException e) {
            log.warn("Could not save snapshot {}: {}", file, e.getMessage());
        }
    }

    // The file format is kept apart from the domain records so they can change freely.
    record SnapshotJson(Instant updatedAt, List<RepositoryJson> repositories,
            Map<String, Map<String, Long>> languages) {

        static SnapshotJson from(CodeSnapshot snapshot) {
            return new SnapshotJson(snapshot.updatedAt(),
                    snapshot.repositories().stream().map(RepositoryJson::from).toList(),
                    snapshot.languages());
        }

        CodeSnapshot toSnapshot() {
            return new CodeSnapshot(updatedAt,
                    repositories == null ? List.of() : repositories.stream().map(RepositoryJson::toDomain).toList(),
                    languages);
        }
    }

    record RepositoryJson(String name, String description, String url, String language, int stars, int forks,
            Instant lastPush, List<String> topics, boolean fork, boolean archived) {

        static RepositoryJson from(CodeRepository repo) {
            return new RepositoryJson(repo.name(), repo.description(), repo.url().toString(), repo.mainLanguage(),
                    repo.stars(), repo.forks(), repo.lastPush(), repo.topics(), repo.fork(), repo.archived());
        }

        CodeRepository toDomain() {
            return new CodeRepository(name, description, URI.create(url), language, stars, forks, lastPush,
                    topics, fork, archived);
        }
    }
}
