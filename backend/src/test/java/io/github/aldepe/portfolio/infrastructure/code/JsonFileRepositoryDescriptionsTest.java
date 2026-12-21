package io.github.aldepe.portfolio.infrastructure.code;

import static org.assertj.core.api.Assertions.assertThat;

import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class JsonFileRepositoryDescriptionsTest {

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    @TempDir
    Path folder;

    @Test
    void findsTheDescriptionOfARepositoryInALanguage() throws IOException {
        Path file = Files.writeString(folder.resolve("repositories.json"), """
                { "workout-api": { "en": "Workout API", "ca": "API d'entrenaments", "es": " " } }
                """);
        var descriptions = new JsonFileRepositoryDescriptions(file, jsonMapper);

        assertThat(descriptions.describe("workout-api", ContentLanguage.CA)).contains("API d'entrenaments");
        assertThat(descriptions.describe("workout-api", ContentLanguage.ES)).isEmpty();
        assertThat(descriptions.describe("other", ContentLanguage.EN)).isEmpty();
    }

    @Test
    void hasNothingWhenTheFileIsMissingOrBroken() throws IOException {
        Path broken = Files.writeString(folder.resolve("broken.json"), "{ not json");

        assertThat(new JsonFileRepositoryDescriptions(folder.resolve("none.json"), jsonMapper)
                .describe("workout-api", ContentLanguage.EN)).isEmpty();
        assertThat(new JsonFileRepositoryDescriptions(broken, jsonMapper)
                .describe("workout-api", ContentLanguage.EN)).isEmpty();
    }
}
