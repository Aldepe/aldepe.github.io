package io.github.aldepe.portfolio.infrastructure.linkedin;

import io.github.aldepe.portfolio.application.post.port.PostArchive;
import io.github.aldepe.portfolio.domain.post.Post;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Set;
import tools.jackson.databind.MappingIterator;
import tools.jackson.dataformat.csv.CsvMapper;
import tools.jackson.dataformat.csv.CsvSchema;

/**
 * Reads Shares.csv from the LinkedIn data export. Kept as a fallback for the API (ADR-0018).
 */
public class LinkedInSharesCsvArchive implements PostArchive {

    private final Path file;
    private final LinkedInShareRows rows;
    private final CsvMapper csvMapper = CsvMapper.builder().build();

    public LinkedInSharesCsvArchive(Path file, Set<String> publicVisibilities) {
        this.file = file;
        this.rows = new LinkedInShareRows(publicVisibilities);
    }

    @Override
    public List<Post> readAll() {
        if (!Files.exists(file)) {
            throw new IllegalStateException("LinkedIn export not found at " + file.toAbsolutePath()
                    + ". Copy Shares.csv there first.");
        }
        return rows.toPosts(readRows());
    }

    private List<Map<String, String>> readRows() {
        CsvSchema schema = CsvSchema.emptySchema().withHeader();
        try (MappingIterator<Map<String, String>> lines = csvMapper.readerFor(Map.class).with(schema)
                .readValues(file.toFile())) {
            return lines.readAll();
        }
    }
}
