package io.github.aldepe.portfolio.infrastructure.linkedin;

import io.github.aldepe.portfolio.application.post.port.PostArchive;
import io.github.aldepe.portfolio.domain.post.Post;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import tools.jackson.databind.MappingIterator;
import tools.jackson.dataformat.csv.CsvMapper;
import tools.jackson.dataformat.csv.CsvSchema;

/**
 * Reads Shares.csv from the LinkedIn data export.
 * Columns used: Date, ShareLink, ShareCommentary, Visibility.
 */
public class LinkedInSharesCsvArchive implements PostArchive {

    private static final Logger log = LoggerFactory.getLogger(LinkedInSharesCsvArchive.class);

    // The export writes dates like "2024-03-05 10:22:31", in UTC.
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final Path file;
    private final Set<String> publicVisibilities;
    private final CsvMapper csvMapper = CsvMapper.builder().build();

    public LinkedInSharesCsvArchive(Path file, Set<String> publicVisibilities) {
        this.file = file;
        this.publicVisibilities = Set.copyOf(publicVisibilities);
    }

    @Override
    public List<Post> readAll() {
        if (!Files.exists(file)) {
            throw new IllegalStateException("LinkedIn export not found at " + file.toAbsolutePath()
                    + ". Copy Shares.csv there first.");
        }
        List<Map<String, String>> rows = readRows();
        logVisibilities(rows);
        return rows.stream().map(this::toPost).toList();
    }

    private List<Map<String, String>> readRows() {
        CsvSchema schema = CsvSchema.emptySchema().withHeader();
        try (MappingIterator<Map<String, String>> rows = csvMapper.readerFor(Map.class).with(schema)
                .readValues(file.toFile())) {
            return rows.readAll();
        }
    }

    private Post toPost(Map<String, String> row) {
        String link = row.get("ShareLink");
        return new Post(
                URI.create(link),
                LinkedInLinks.embedUrlFor(link).orElse(null),
                LocalDateTime.parse(row.get("Date"), DATE).toInstant(ZoneOffset.UTC),
                row.get("ShareCommentary"),
                publicVisibilities.contains(row.get("Visibility")));
    }

    private void logVisibilities(List<Map<String, String>> rows) {
        Map<String, Long> byVisibility = rows.stream().collect(Collectors.groupingBy(
                row -> String.valueOf(row.get("Visibility")), TreeMap::new, Collectors.counting()));
        byVisibility.forEach((visibility, count) -> log.info("{} post(s) with visibility {} -> {}",
                count, visibility, publicVisibilities.contains(visibility) ? "kept" : "skipped"));
    }
}
