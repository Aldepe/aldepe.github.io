package io.github.aldepe.portfolio.infrastructure.resume.jsonresume;

import io.github.aldepe.portfolio.application.resume.port.ResumeSource;
import io.github.aldepe.portfolio.application.resume.port.ResumeUnavailableException;
import io.github.aldepe.portfolio.domain.content.ContentLanguage;
import io.github.aldepe.portfolio.domain.resume.Resume;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.Objects;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/**
 * Reads the CV from JSON Resume files on disk, one file per language.
 * A language without its own file gets the English one.
 */
public class JsonResumeFileSource implements ResumeSource {

    private final Map<ContentLanguage, Path> files;
    private final ObjectMapper objectMapper;
    private final JsonResumeMapper mapper = new JsonResumeMapper();

    public JsonResumeFileSource(Map<ContentLanguage, Path> files, ObjectMapper objectMapper) {
        if (!files.containsKey(ContentLanguage.DEFAULT)) {
            throw new IllegalArgumentException("The English CV file is required");
        }
        this.files = Map.copyOf(files);
        this.objectMapper = Objects.requireNonNull(objectMapper);
    }

    @Override
    public Resume load(ContentLanguage language) {
        Path file = files.getOrDefault(language, files.get(ContentLanguage.DEFAULT));
        JsonResumeDocument document = read(file);
        try {
            return mapper.toResume(document);
        } catch (IllegalArgumentException | NullPointerException e) {
            throw new ResumeUnavailableException("The CV in " + file + " is missing data or has bad values", e);
        }
    }

    private JsonResumeDocument read(Path file) {
        try (InputStream input = Files.newInputStream(file)) {
            return objectMapper.readValue(input, JsonResumeDocument.class);
        } catch (IOException | JacksonException e) {
            throw new ResumeUnavailableException("Could not read the CV from " + file, e);
        }
    }
}
