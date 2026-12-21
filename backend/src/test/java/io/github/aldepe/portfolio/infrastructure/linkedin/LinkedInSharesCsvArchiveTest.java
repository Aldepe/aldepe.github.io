package io.github.aldepe.portfolio.infrastructure.linkedin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import io.github.aldepe.portfolio.domain.post.Post;
import java.net.URI;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;

class LinkedInSharesCsvArchiveTest {

    private final Path sample = Path.of("src/test/resources/linkedin/Shares.csv");

    @Test
    void readsEveryRowAndMarksWhichArePublic() {
        List<Post> posts = new LinkedInSharesCsvArchive(sample, Set.of("PUBLIC")).readAll();

        assertThat(posts).hasSize(2);
        Post first = posts.get(0);
        assertThat(first.publishedAt()).isEqualTo(Instant.parse("2026-11-02T09:15:00Z"));
        assertThat(first.text()).isEqualTo("Happy to share my new project, built with \"Spring Boot 4\".\nIt took a while!");
        assertThat(first.embedUrl())
                .isEqualTo(URI.create("https://www.linkedin.com/embed/feed/update/urn:li:share:7390000000000000001"));
        assertThat(first.publiclyVisible()).isTrue();
        assertThat(posts.get(1).publiclyVisible()).isFalse();
    }

    @Test
    void failsWithAClearMessageWhenTheExportIsMissing() {
        assertThatThrownBy(() -> new LinkedInSharesCsvArchive(Path.of("nowhere/Shares.csv"), Set.of("PUBLIC")).readAll())
                .hasMessageContaining("Copy Shares.csv there first");
    }
}
