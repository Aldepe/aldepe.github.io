package io.github.aldepe.portfolio.infrastructure.linkedin;

import io.github.aldepe.portfolio.domain.post.Post;
import java.net.URI;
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

/**
 * Turns the rows of LinkedIn's shares data into posts. The data export (Shares.csv) and the
 * Member Data Portability API give the same columns: Date, ShareLink, ShareCommentary, Visibility.
 */
final class LinkedInShareRows {

    private static final Logger log = LoggerFactory.getLogger(LinkedInShareRows.class);

    // Dates come like "2024-03-05 10:22:31", in UTC.
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final Set<String> publicVisibilities;

    LinkedInShareRows(Set<String> publicVisibilities) {
        this.publicVisibilities = Set.copyOf(publicVisibilities);
    }

    List<Post> toPosts(List<Map<String, String>> rows) {
        logVisibilities(rows);
        return rows.stream().map(this::toPost).toList();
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

    // Only counts are logged, never the text, so the logs show nothing private.
    private void logVisibilities(List<Map<String, String>> rows) {
        Map<String, Long> byVisibility = rows.stream().collect(Collectors.groupingBy(
                row -> String.valueOf(row.get("Visibility")), TreeMap::new, Collectors.counting()));
        byVisibility.forEach((visibility, count) -> log.info("{} post(s) with visibility {} -> {}",
                count, visibility, publicVisibilities.contains(visibility) ? "kept" : "skipped"));
    }
}
