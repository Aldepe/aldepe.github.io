package io.github.aldepe.portfolio.infrastructure.code;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.aldepe.portfolio.domain.code.CodeRepository;
import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class JsonFileCodeSnapshotStoreTest {

    @TempDir
    Path folder;

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    @Test
    void savesAndLoadsASnapshot() {
        var store = new JsonFileCodeSnapshotStore(folder.resolve("nested/snapshot.json"), jsonMapper);
        var repo = new CodeRepository("demo", "A demo", URI.create("https://github.com/me/demo"), "Java",
                2, 1, Instant.parse("2026-12-01T00:00:00Z"), List.of("spring"), false, false);
        var snapshot = new CodeSnapshot(Instant.parse("2026-12-21T10:00:00Z"), List.of(repo),
                Map.of("demo", Map.of("Java", 10L)));

        store.save(snapshot);

        assertThat(store.load()).contains(snapshot);
    }

    @Test
    void missingFileMeansNoSnapshot() {
        assertThat(new JsonFileCodeSnapshotStore(folder.resolve("none.json"), jsonMapper).load()).isEmpty();
    }

    @Test
    void brokenFileMeansNoSnapshot() throws IOException {
        Path file = Files.writeString(folder.resolve("broken.json"), "{ not json");

        assertThat(new JsonFileCodeSnapshotStore(file, jsonMapper).load()).isEmpty();
    }
}
