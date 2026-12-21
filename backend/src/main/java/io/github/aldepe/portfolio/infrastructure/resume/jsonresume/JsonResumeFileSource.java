package io.github.aldepe.portfolio.infrastructure.resume.jsonresume;

import io.github.aldepe.portfolio.application.resume.port.ResumeSource;
import io.github.aldepe.portfolio.application.resume.port.ResumeUnavailableException;
import io.github.aldepe.portfolio.domain.resume.Resume;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Objects;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * Reads the CV from a JSON Resume file on disk.
 */
public class JsonResumeFileSource implements ResumeSource {

    private final Path file;
    private final ObjectMapper objectMapper;
    private final JsonResumeMapper mapper = new JsonResumeMapper();

    public JsonResumeFileSource(Path file, ObjectMapper objectMapper) {
        this.file = Objects.requireNonNull(file);
        this.objectMapper = Objects.requireNonNull(objectMapper);
    }

    @Override
    public Resume load() {
        JsonResumeDocument document = read();
        try {
            return mapper.toResume(document);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new ResumeUnavailableException("The CV in " + file + " is missing data or has bad values", e);
        }
    }

    private JsonResumeDocument read() {
        try (InputStream input = Files.newInputStream(file)) {
            return objectMapper.readValue(input, JsonResumeDocument.class);
        } catch (IOException | JacksonException e) {
            throw new ResumeUnavailableException("Could not read the CV from " + file, e);
        }
    }
}
